import "server-only";
import { headers } from "next/headers";

const VERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify";
const TIMEOUT_MS = 5000;

/**
 * Asks Cloudflare whether a Turnstile token is genuine (tokens are single-use).
 * Fails closed: no secret, no token or an unreachable service all mean "not verified".
 */
export async function verifyTurnstile(token: unknown): Promise<boolean> {
  const secret = process.env.TURNSTILE_SECRET_KEY;
  if (!secret || typeof token !== "string" || !token || token.length > 2048) return false;

  const body = new URLSearchParams({ secret, response: token });
  const ip = (await headers()).get("cf-connecting-ip");
  if (ip) body.set("remoteip", ip);

  try {
    const res = await fetch(VERIFY_URL, {
      method: "POST",
      body,
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const data = (await res.json()) as { success?: boolean; "error-codes"?: string[] };
    if (!data.success) console.warn("Turnstile rejected", data["error-codes"]);
    return data.success === true;
  } catch (error) {
    console.error(`Turnstile verify failed: ${(error as Error).message}`);
    return false;
  }
}
