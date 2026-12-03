/**
 * Telegram Bot API for owner notifications (also used by the scheduled job, hence no `server-only`). Never throws: a failed message must not break an
 * order. The bot token sits in the request URL, so errors are logged without it.
 */
const TIMEOUT_MS = 5000;

export type Button = { text: string; data: string };

export const escapeHtml = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

async function call<T>(method: string, body: Record<string, unknown>): Promise<T | null> {
  const token = process.env.TELEGRAM_BOT_TOKEN;
  if (!token) return null;
  try {
    const res = await fetch(`https://api.telegram.org/bot${token}/${method}`, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify(body),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json()) as { ok?: boolean; result?: T; description?: string };
    if (!res.ok || !data.ok) {
      console.error(`Telegram ${method} failed: ${res.status} ${data.description ?? ""}`);
      return null;
    }
    return data.result ?? null;
  } catch (error) {
    console.error(`Telegram ${method} failed: ${(error as Error).name}`);
    return null;
  }
}

const keyboard = (buttons: Button[]) =>
  buttons.length
    ? { inline_keyboard: [buttons.map((b) => ({ text: b.text, callback_data: b.data }))] }
    : undefined;

/** The owner's chat: the only one the bot talks to or takes commands from. */
export const ownerChatId = () => process.env.TELEGRAM_CHAT_ID ?? "";

/** `html` must already be escaped. Returns the message id, or null if it was not sent. */
export async function sendToOwner(html: string, buttons: Button[] = []): Promise<number | null> {
  const chat = ownerChatId();
  if (!chat) return null;
  const sent = await call<{ message_id: number }>("sendMessage", {
    chat_id: chat,
    text: html,
    parse_mode: "HTML",
    reply_markup: keyboard(buttons),
  });
  return sent?.message_id ?? null;
}

export async function editOwnerMessage(messageId: number, html: string, buttons: Button[] = []) {
  await call("editMessageText", {
    chat_id: ownerChatId(),
    message_id: messageId,
    text: html,
    parse_mode: "HTML",
    reply_markup: keyboard(buttons) ?? { inline_keyboard: [] },
  });
}

export async function answerCallback(id: string, text: string) {
  await call("answerCallbackQuery", { callback_query_id: id, text });
}
