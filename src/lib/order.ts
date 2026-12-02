import { z } from "zod";
import { normalizeUaPhone } from "./phone";

/** Checkout options and rules, shared by the form and the server action. */

export type Carrier = "np" | "ukrposhta" | "meest" | "pickup";
export type Payment = "iban" | "cod" | "cash";

export const carriers: { id: Carrier; label: string; hint: string }[] = [
  { id: "pickup", label: "Самовивіз", hint: "Час і місце узгодимо телефоном" },
  { id: "np", label: "Нова пошта", hint: "Відділення або поштомат" },
  { id: "ukrposhta", label: "Укрпошта", hint: "Доставка у відділення за індексом" },
  { id: "meest", label: "Meest", hint: "Доставка у відділення" },
];

export const payments: { id: Payment; label: string; hint: string; unavailable: string }[] = [
  {
    id: "iban",
    label: "Оплата на рахунок (IBAN)",
    hint: "Реквізити покажемо після оформлення, оплатити протягом 48 годин",
    unavailable: "",
  },
  {
    id: "cod",
    label: "Накладений платіж",
    hint: "Комісія перевізника сплачується при отриманні",
    unavailable: "Доступно лише для Нової пошти",
  },
  {
    id: "cash",
    label: "Готівкою при отриманні",
    hint: "Оплата під час самовивозу",
    unavailable: "Доступно лише для самовивозу",
  },
];

export const allowedPayments: Record<Carrier, Payment[]> = {
  np: ["iban", "cod"],
  ukrposhta: ["iban"],
  meest: ["iban"],
  pickup: ["iban", "cash"],
};

export type DeliveryField = { name: string; label: string; pattern?: RegExp; error: string };

const city: DeliveryField = { name: "city", label: "Місто", error: "Вкажіть місто" };
const office: DeliveryField = { name: "office", label: "Відділення", error: "Вкажіть відділення" };

export const deliveryFields: Record<Carrier, DeliveryField[]> = {
  pickup: [],
  // searched through the Nova Poshta API (NovaPoshtaFields)
  np: [city, { ...office, label: "Відділення або поштомат" }],
  ukrposhta: [
    {
      name: "zip",
      label: "Індекс",
      pattern: /^\d{5}$/,
      error: "Індекс складається з 5 цифр",
    },
    city,
    { name: "address", label: "Адреса", error: "Вкажіть адресу" },
  ],
  meest: [city, office],
};

const required = (message: string, max = 80) => z.string().trim().min(2, message).max(max);

export const contactsSchema = z.object({
  firstName: required("Вкажіть ім'я"),
  lastName: required("Вкажіть прізвище"),
  phone: z
    .string()
    .refine((v) => normalizeUaPhone(v) !== null, "Вкажіть номер телефону")
    .transform((v) => normalizeUaPhone(v)!),
  email: z.email("Вкажіть email").max(120),
});

export type Errors = Record<string, string>;

/** Only the fields of the chosen carrier are kept. */
export function checkDelivery(carrier: Carrier, values: Record<string, string>) {
  const errors: Errors = {};
  const delivery: Record<string, string> = {};
  for (const f of deliveryFields[carrier]) {
    const v = (values[f.name] ?? "").trim();
    if (!v || v.length > 160 || (f.pattern && !f.pattern.test(v))) errors[f.name] = f.error;
    delivery[f.name] = v;
  }
  return { errors, delivery };
}

export const orderSchema = z.object({
  contacts: contactsSchema,
  carrier: z.enum(["np", "ukrposhta", "meest", "pickup"]),
  delivery: z.record(z.string(), z.string()),
  payment: z.enum(["iban", "cod", "cash"]),
  comment: z.string().trim().max(500),
  accepted: z.literal(true, "Потрібна згода з умовами"),
  lines: z
    .array(z.object({ variantId: z.int().positive(), qty: z.int().min(1).max(999) }))
    .min(1)
    .max(100),
  website: z.string().max(0), // honeypot: bots fill every field
  turnstileToken: z.string().min(1, "Не вдалося підтвердити, що ви не робот").max(2048),
});

export type OrderInput = z.input<typeof orderSchema>;

/** "Нова пошта · Київ · відділення №24" */
export function deliveryLabel(carrier: Carrier, delivery: Record<string, string>): string {
  const name = carriers.find((c) => c.id === carrier)!.label;
  return [name, ...deliveryFields[carrier].map((f) => delivery[f.name])]
    .filter(Boolean)
    .join(" · ");
}

export const orderNumber = (id: number) => id + 10_000;
