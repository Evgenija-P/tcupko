import "server-only";
import { and, eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, productVariants } from "@/db/schema";

export async function getOrder(token: string) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.token, token));
  if (!order) return null;
  const items = await db
    .select({
      id: orderItems.id,
      name: orderItems.name,
      sku: orderItems.sku,
      size: orderItems.size,
      price: orderItems.price,
      qty: orderItems.qty,
      // Literal table names: see the note on correlated subqueries in catalog.ts.
      imagePath: sql<
        string | null
      >`(SELECT i.path FROM product_images i WHERE i.product_id = product_variants.product_id ORDER BY i.sort LIMIT 1)`,
    })
    .from(orderItems)
    .innerJoin(productVariants, eq(productVariants.id, orderItems.variantId))
    .where(eq(orderItems.orderId, order.id));
  return { order, items };
}

/** Everything the owner's Telegram card needs. */
export async function getOrderForMessage(id: number) {
  const db = getDb();
  const [order] = await db.select().from(orders).where(eq(orders.id, id));
  if (!order) return null;
  const items = await db
    .select({
      name: orderItems.name,
      sku: orderItems.sku,
      size: orderItems.size,
      qty: orderItems.qty,
      price: orderItems.price,
    })
    .from(orderItems)
    .where(eq(orderItems.orderId, id));
  return { ...order, items };
}

export async function setOwnerNotified(id: number, messageId: number) {
  await getDb()
    .update(orders)
    .set({ ownerNotifiedAt: new Date(), telegramMessageId: messageId })
    .where(eq(orders.id, id));
}

/** new → paid. Returns false if the order was not "new" (already handled). */
export async function markPaid(id: number, shipDate: string): Promise<boolean> {
  const done = await getDb()
    .update(orders)
    .set({ status: "paid", shipDate })
    .where(and(eq(orders.id, id), eq(orders.status, "new")))
    .returning({ id: orders.id });
  return done.length > 0;
}

/**
 * new → cancelled and the stock goes back. One D1 batch (one transaction): the stock is
 * returned only while the order is still "new", and the status flips in the last statement,
 * so a double click returns the stock once. Returns false if it was not "new".
 */
export async function cancelOrder(id: number): Promise<boolean> {
  const db = getDb();
  const items = await db
    .select({ variantId: orderItems.variantId, qty: orderItems.qty })
    .from(orderItems)
    .where(eq(orderItems.orderId, id));
  const stillNew = sql`EXISTS (SELECT 1 FROM orders WHERE id = ${id} AND status = 'new')`;

  // the list always ends with the status update, so it is never empty
  const statements = [
    ...items.map((i) =>
      db
        .update(productVariants)
        .set({ stock: sql`${productVariants.stock} + ${i.qty}` })
        .where(and(eq(productVariants.id, i.variantId), stillNew)),
    ),
    db
      .update(orders)
      .set({ status: "cancelled" })
      .where(and(eq(orders.id, id), eq(orders.status, "new")))
      .returning({ id: orders.id }),
  ] as unknown as Parameters<typeof db.batch>[0];
  const results = await db.batch(statements);
  const last = results[results.length - 1] as { id: number }[];
  return last.length > 0;
}

export async function setCustomerEmailSent(id: number) {
  await getDb().update(orders).set({ customerEmailSentAt: new Date() }).where(eq(orders.id, id));
}
