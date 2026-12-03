import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { getOrder, getOrderForMessage, setOwnerNotified } from "@/db/queries/order";
import { leads } from "@/db/schema";
import { inBackground } from "./background";
import { orderButtons, orderMessage } from "./order-message";
import { sendToOwner } from "./telegram";

export function notifyNewOrder(token: string) {
  inBackground("Owner order notification", async () => {
    const found = await getOrder(token);
    const order = found && (await getOrderForMessage(found.order.id));
    if (!order) return;
    const messageId = await sendToOwner(orderMessage(order), orderButtons(order));
    if (messageId) await setOwnerNotified(order.id, messageId);
  });
}

/** `html` is a ready, escaped message (see order-message.ts). */
export function notifyLead(id: number, html: string) {
  inBackground("Owner lead notification", async () => {
    const messageId = await sendToOwner(html);
    if (messageId) {
      await getDb().update(leads).set({ ownerNotifiedAt: new Date() }).where(eq(leads.id, id));
    }
  });
}
