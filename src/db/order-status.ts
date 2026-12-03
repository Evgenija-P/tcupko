import { and, eq, lt, sql } from "drizzle-orm";
import type { DrizzleD1Database } from "drizzle-orm/d1";
import type * as schema from "./schema";
import { orderItems, orders, productVariants } from "./schema";

/**
 * Order status changes, with the database passed in so they work both inside a request and
 * in the scheduled job (which has no request context). No `server-only`: the job bundles this.
 */
export type Db = DrizzleD1Database<typeof schema>;

/** Everything the owner's Telegram card needs. */
export async function loadOrderForMessage(db: Db, id: number) {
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

/** new → paid. Returns false if the order was not "new" (already handled). */
export async function markOrderPaid(db: Db, id: number, shipDate: string): Promise<boolean> {
  const done = await db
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
export async function cancelNewOrder(db: Db, id: number): Promise<boolean> {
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

/** IBAN orders still "new" whose payment deadline has passed. */
export async function findExpiredIbanOrders(db: Db, now: Date): Promise<number[]> {
  const rows = await db
    .select({ id: orders.id })
    .from(orders)
    .where(and(eq(orders.status, "new"), eq(orders.payment, "iban"), lt(orders.payUntil, now)));
  return rows.map((r) => r.id);
}
