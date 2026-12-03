"use server";

import { z } from "zod";
import { getDb } from "@/db";
import { leads } from "@/db/schema";
import type { LeadState } from "@/app/contacts/actions";
import { notifyLead } from "@/lib/notify-owner";
import { wholesaleMessage } from "@/lib/order-message";
import { normalizeUaPhone } from "@/lib/phone";
import { verifyTurnstile } from "@/lib/turnstile";

const schema = z.object({
  company: z.string().trim().max(120),
  name: z.string().trim().min(2, "Вкажіть контактну особу").max(80),
  phone: z.string().trim(),
  email: z.union([z.literal(""), z.email("Вкажіть правильний email").max(120)]),
  items: z.string().trim().min(3, "Вкажіть назви товарів і кількість").max(2000),
  comment: z.string().trim().max(1000),
  website: z.string().max(0).optional(), // honeypot: bots fill every field
  turnstile: z.string().max(2048).optional(),
});

/** The wholesale request: saved as a lead, the owner gets it in Telegram. */
export async function sendWholesaleRequest(_: LeadState, form: FormData): Promise<LeadState> {
  const parsed = schema.safeParse(Object.fromEntries(form));
  if (!parsed.success)
    return { ok: false, error: parsed.error.issues[0]?.message ?? "Перевірте форму" };
  const { company, name, email, items, comment } = parsed.data;

  const phone = normalizeUaPhone(parsed.data.phone);
  if (!phone) return { ok: false, error: "Вкажіть номер у форматі +380 XX XXX XX XX" };
  if (!(await verifyTurnstile(parsed.data.turnstile))) {
    return { ok: false, error: "Не вдалося підтвердити, що ви не робот. Спробуйте ще раз." };
  }

  const [lead] = await getDb()
    .insert(leads)
    .values({
      type: "wholesale",
      name,
      phone,
      email: email || null,
      payload: { company, items, comment },
    })
    .returning({ id: leads.id });
  notifyLead(lead.id, wholesaleMessage({ company, name, phone, email, items, comment }));
  return { ok: true };
}
