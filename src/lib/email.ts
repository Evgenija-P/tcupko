import "server-only";

/**
 * Sends a transactional email through Resend. Never throws: the order is the source of truth,
 * the email is a side effect (a failure leaves `customerEmailSentAt` empty so it can be re-sent).
 */
const TIMEOUT_MS = 8000;
export const MAIL_FROM = "Цупко <orders@tcupko.shop>";
export const MAIL_REPLY_TO = "info@tcupko.shop";

type Mail = {
  to: string;
  subject: string;
  html: string;
  text: string;
  /** Deterministic per business object, so a retry never sends a second copy. */
  idempotencyKey: string;
};

export async function sendEmail(mail: Mail): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const res = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        authorization: `Bearer ${key}`,
        "content-type": "application/json",
        "idempotency-key": mail.idempotencyKey,
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        reply_to: MAIL_REPLY_TO,
        to: [mail.to],
        subject: mail.subject,
        html: mail.html,
        text: mail.text,
      }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    if (!res.ok) {
      // the response body can echo request data: log the status only
      console.error(`Resend failed: ${res.status}`);
      return false;
    }
    return true;
  } catch (error) {
    console.error(`Resend failed: ${(error as Error).name}`);
    return false;
  }
}
