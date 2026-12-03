import { getOrderForMessage, cancelOrder, markPaid } from "@/db/queries/order";
import { orderButtons, orderMessage } from "@/lib/order-message";
import { nextShipDate } from "@/lib/shipping";
import { answerCallback, editOwnerMessage, ownerChatId } from "@/lib/telegram";

type Update = {
  callback_query?: {
    id: string;
    data?: string;
    message?: { message_id: number; chat: { id: number } };
  };
};

/**
 * Telegram webhook: the owner's "Оплачено" / "Скасувати" buttons under an order card.
 * Bad secret → 401 (a retry can never succeed). A DB failure → 500 (Telegram retries).
 */
export async function POST(request: Request) {
  const secret = process.env.TELEGRAM_WEBHOOK_SECRET;
  if (!secret || request.headers.get("x-telegram-bot-api-secret-token") !== secret) {
    return new Response("Forbidden", { status: 401 });
  }

  let update: Update;
  try {
    update = (await request.json()) as Update;
  } catch {
    return new Response("Bad request", { status: 400 });
  }

  const query = update.callback_query;
  const match = /^(paid|cancel):(\d{1,9})$/.exec(query?.data ?? "");
  // anything that is not a button press from the owner's own chat is ignored (200)
  if (!query || !match || String(query.message?.chat.id) !== ownerChatId()) {
    return Response.json({ ok: true });
  }

  const [, action, rawId] = match;
  const id = Number(rawId);
  const changed =
    action === "paid" ? await markPaid(id, nextShipDate(new Date())) : await cancelOrder(id);

  const order = await getOrderForMessage(id);
  if (order && query.message) {
    await editOwnerMessage(query.message.message_id, orderMessage(order), orderButtons(order));
  }
  await answerCallback(query.id, changed ? "Готово" : "Замовлення вже оброблено");
  return Response.json({ ok: true });
}
