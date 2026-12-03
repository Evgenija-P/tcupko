import "server-only";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { getOrder, getOrderForMessage, setOwnerNotified } from "@/db/queries/order";
import { leads } from "@/db/schema";
import { inBackground } from "./background";
import { leadMessage, orderButtons, orderMessage } from "./order-message";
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

type LeadInfo = Parameters<typeof leadMessage>[0];

export function notifyLead(id: number, info: LeadInfo) {
  inBackground("Owner lead notification", async () => {
    const messageId = await sendToOwner(leadMessage(info));
    if (messageId) {
      await getDb().update(leads).set({ ownerNotifiedAt: new Date() }).where(eq(leads.id, id));
    }
  });
}
