import { drizzle } from "drizzle-orm/d1";
import * as schema from "@/db/schema";
import { cancelNewOrder, findExpiredIbanOrders, loadOrderForMessage } from "@/db/order-status";
import { orderMessage } from "./order-message";
import { orderNumber } from "./order";
import { editOwnerMessage, sendToOwner } from "./telegram";

/**
 * Hourly job: an IBAN order not paid within 48 hours is cancelled and its stock goes back.
 * Runs outside a request, so it takes the Worker `env` and builds its own database client.
 * Safe to repeat: `cancelNewOrder` only acts on orders that are still "new".
 */
export async function expireUnpaidOrders(env: { DB: D1Database } & Record<string, unknown>) {
  // the shared helpers read secrets (Telegram) from process.env
  for (const [key, value] of Object.entries(env)) {
    if (typeof value === "string") process.env[key] = value;
  }
  const db = drizzle(env.DB, { schema, casing: "snake_case" });

  for (const id of await findExpiredIbanOrders(db, new Date())) {
    if (!(await cancelNewOrder(db, id))) continue;
    const order = await loadOrderForMessage(db, id);
    if (order?.telegramMessageId) {
      await editOwnerMessage(order.telegramMessageId, orderMessage(order));
    }
    await sendToOwner(
      `⌛ Замовлення №${orderNumber(id)} скасовано автоматично: не оплачено за 48 годин. Товар повернуто на склад.`,
    );
  }
}
