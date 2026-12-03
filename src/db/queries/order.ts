import "server-only";
import { eq, sql } from "drizzle-orm";
import { getDb } from "@/db";
import { orderItems, orders, productVariants } from "@/db/schema";
import { cancelNewOrder, loadOrderForMessage, markOrderPaid } from "@/db/order-status";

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

export const getOrderForMessage = (id: number) => loadOrderForMessage(getDb(), id);

export async function setOwnerNotified(id: number, messageId: number) {
  await getDb()
    .update(orders)
    .set({ ownerNotifiedAt: new Date(), telegramMessageId: messageId })
    .where(eq(orders.id, id));
}

export const markPaid = (id: number, shipDate: string) => markOrderPaid(getDb(), id, shipDate);

export const cancelOrder = (id: number) => cancelNewOrder(getDb(), id);

export async function setCustomerEmailSent(id: number) {
  await getDb().update(orders).set({ customerEmailSentAt: new Date() }).where(eq(orders.id, id));
}
