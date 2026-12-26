"use server";

import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { getCartItems } from "@/db/queries/cart";
import { orderItems, orders, productVariants } from "@/db/schema";
import { allowedPayments, checkDelivery, orderSchema, type OrderInput } from "@/lib/order";
import { notifyCustomer } from "@/lib/notify-customer";
import { notifyNewOrder } from "@/lib/notify-owner";
import { priceCart } from "@/lib/pricing";
import { nextShipDate } from "@/lib/shipping";
import { verifyTurnstile } from "@/lib/turnstile";

export type PlaceOrderResult =
  | { ok: true; token: string }
  /** Something sold out meanwhile: the client re-reads the stock and asks to confirm again. */
  | { ok: false; reason: "stock" }
  | { ok: false; reason: "invalid"; error: string };

const PAY_HOURS = 48;

/** Prices and totals come from the DB; the client sends only ids and quantities. */
export async function placeOrder(input: OrderInput): Promise<PlaceOrderResult> {
  const invalid = (error: string) => ({ ok: false, reason: "invalid", error }) as const;

  const parsed = orderSchema.safeParse(input);
  if (!parsed.success) return invalid(parsed.error.issues[0]?.message ?? "Перевірте поля форми");
  if (!(await verifyTurnstile(parsed.data.turnstileToken))) {
    return invalid("Не вдалося підтвердити, що ви не робот. Спробуйте ще раз.");
  }
  const { contacts, carrier, payment, comment, lines } = parsed.data;
  if (!allowedPayments[carrier].includes(payment)) {
    return invalid("Такий спосіб оплати недоступний для цієї доставки");
  }
  const { errors, delivery } = checkDelivery(carrier, parsed.data.delivery);
  const [deliveryError] = Object.values(errors);
  if (deliveryError) return invalid(deliveryError);

  const qtyByVariant = new Map<number, number>();
  for (const l of lines) {
    qtyByVariant.set(l.variantId, (qtyByVariant.get(l.variantId) ?? 0) + l.qty);
  }
  const found = await getCartItems([...qtyByVariant.keys()]);
  const items = found.map((i) => ({ ...i, qty: qtyByVariant.get(i.variantId)! }));
  if (items.length !== qtyByVariant.size || items.some((i) => i.qty > i.stock)) {
    return { ok: false, reason: "stock" };
  }

  const totals = priceCart(items);
  const now = new Date();
  const token = crypto.randomUUID();
  const db = getDb();
  const orderId = sql`(SELECT id FROM orders WHERE token = ${token})`;

  try {
    // One D1 batch = one transaction. If another order took the stock first, the
    // CHECK (stock >= 0) constraint fails and nothing at all is written.
    await db.batch([
      db.insert(orders).values({
        token,
        ...contacts,
        carrier,
        delivery,
        payment,
        subtotal: totals.subtotal,
        discount: 0, // no order discounts; the column keeps older orders
        total: totals.total,
        comment: comment || null,
        // IBAN ships after the money arrives, pickup is by arrangement
        shipDate: payment === "cod" ? nextShipDate(now) : null,
        payUntil: payment === "iban" ? new Date(now.getTime() + PAY_HOURS * 3600_000) : null,
      }),
      ...items.map((i) =>
        db
          .update(productVariants)
          .set({ stock: sql`${productVariants.stock} - ${i.qty}` })
          .where(eq(productVariants.id, i.variantId)),
      ),
      ...items.map((i) =>
        db.insert(orderItems).values({
          orderId,
          variantId: i.variantId,
          name: i.name,
          sku: i.sku,
          size: i.size,
          price: i.price,
          qty: i.qty,
        }),
      ),
    ]);
  } catch (error) {
    if (String((error as Error).cause ?? error).includes("CHECK constraint")) {
      return { ok: false, reason: "stock" };
    }
    throw error;
  }

  notifyNewOrder(token);
  await notifyCustomer(token);
  return { ok: true, token };
}
