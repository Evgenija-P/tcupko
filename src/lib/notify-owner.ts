import "server-only";
import { getCloudflareContext } from "@opennextjs/cloudflare";
import { eq } from "drizzle-orm";
import { getDb } from "@/db";
import { getOrder, getOrderForMessage, setOwnerNotified } from "@/db/queries/order";
import { leads } from "@/db/schema";
import { leadMessage, orderButtons, orderMessage } from "./order-message";
import { sendToOwner } from "./telegram";

/**
 * Owner notifications run after the response (waitUntil): a slow or failed Telegram never
 * delays or breaks an order. `ownerNotifiedAt` stays empty if the message did not go out.
 */
function inBackground(task: () => Promise<void>) {
  getCloudflareContext().ctx.waitUntil(
    task().catch((error) => console.error(`Owner notification failed: ${(error as Error).name}`)),
  );
}

export function notifyNewOrder(token: string) {
  inBackground(async () => {
    const found = await getOrder(token);
    const order = found && (await getOrderForMessage(found.order.id));
    if (!order) return;
    const messageId = await sendToOwner(orderMessage(order), orderButtons(order));
    if (messageId) await setOwnerNotified(order.id, messageId);
  });
}

type LeadInfo = Parameters<typeof leadMessage>[0];

export function notifyLead(id: number, info: LeadInfo) {
  inBackground(async () => {
    const messageId = await sendToOwner(leadMessage(info));
    if (messageId) {
      await getDb().update(leads).set({ ownerNotifiedAt: new Date() }).where(eq(leads.id, id));
    }
  });
}
