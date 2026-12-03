"use server";

import { z } from "zod";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import { notifyLead } from "@/lib/notify-owner";
import { contactMessage } from "@/lib/order-message";
import { normalizeUaPhone } from "@/lib/phone";
import { verifyTurnstile } from "@/lib/turnstile";

export type LeadState = { ok: true } | { ok: false; error: string } | null;

const schema = z.object({
  name: z.string().trim().min(2, "Вкажіть ім'я").max(80),
  contact: z.string().trim().min(1, "Вкажіть телефон або email").max(120),
  message: z.string().trim().min(3, "Напишіть повідомлення").max(1500),
  consent: z.literal("on", "Потрібна згода на обробку персональних даних"),
  website: z.string().max(0).optional(), // honeypot: bots fill every field
  turnstile: z.string().max(2048).optional(),
});

/** The contact form: saved as a lead, the owner gets it in Telegram. */
export async function sendContactMessage(_: LeadState, form: FormData): Promise<LeadState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Перевірте форму" };
  const { name, contact, message } = parsed.data;

  const isEmail = contact.includes("@");
  const email = isEmail && z.email().safeParse(contact).success ? contact : null;
  const phone = isEmail ? "" : normalizeUaPhone(contact);
  if (isEmail ? !email : !phone) {
    return { ok: false, error: "Вкажіть телефон у форматі +380 XX XXX XX XX або email" };
  }
  if (!(await verifyTurnstile(parsed.data.turnstile))) {
    return { ok: false, error: "Не вдалося підтвердити, що ви не робот. Спробуйте ще раз." };
  }

  const [lead] = await getDb()
    .insert(leads)
    .values({ type: "contact", name, phone: phone ?? "", email, payload: { message } })
    .returning({ id: leads.id });
  notifyLead(lead.id, contactMessage({ name, contact: email ?? phone ?? contact, message }));
  return { ok: true };
}
