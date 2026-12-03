import { formatPrice } from "./format";
import { deliveryLabel, orderNumber, payments, type Carrier, type Payment } from "./order";
import { escapeHtml as h, type Button } from "./telegram";

type Status = "new" | "paid" | "shipped" | "cancelled";

export type OrderForMessage = {
  id: number;
  firstName: string;
  lastName: string;
  phone: string;
  email: string;
  carrier: Carrier;
  delivery: Record<string, string>;
  payment: Payment;
  subtotal: number;
  discount: number;
  total: number;
  comment: string | null;
  status: Status;
  shipDate: string | null;
  items: { name: string; sku: string; size: string; qty: number; price: number }[];
};

const statusLine: Record<Status, string> = {
  new: "🆕 Нове",
  paid: "✅ Оплачено",
  shipped: "📦 Відправлено",
  cancelled: "❌ Скасовано",
};

/** The owner's order card. Every customer-provided string is escaped (Telegram HTML mode). */
export function orderMessage(o: OrderForMessage): string {
  const lines = [
    `<b>Замовлення №${orderNumber(o.id)}</b>`,
    statusLine[o.status],
    "",
    `${h(o.firstName)} ${h(o.lastName)} · ${h(o.phone)}`,
    h(o.email),
    "",
    h(deliveryLabel(o.carrier, o.delivery)),
    `${h(payments.find((p) => p.id === o.payment)!.label)}`,
    ...(o.shipDate ? [`Відправка: ${h(o.shipDate)}`] : []),
    "",
    ...o.items.map(
      (i) =>
        `• ${h(i.name)}${i.size ? ` (${h(i.size)})` : ""} · ${i.qty} шт × ${formatPrice(i.price)}`,
    ),
    "",
    o.discount > 0
      ? `Разом: <b>${formatPrice(o.total)}</b> (знижка −${formatPrice(o.discount)})`
      : `Разом: <b>${formatPrice(o.total)}</b>`,
    ...(o.comment ? ["", `Коментар: ${h(o.comment)}`] : []),
  ];
  return lines.join("\n");
}

/** Buttons depend on what the owner can still do with the order. */
export function orderButtons(o: Pick<OrderForMessage, "id" | "status" | "payment">): Button[] {
  if (o.status !== "new") return [];
  return [
    ...(o.payment === "iban" ? [{ text: "✅ Оплачено", data: `paid:${o.id}` }] : []),
    { text: "❌ Скасувати", data: `cancel:${o.id}` },
  ];
}

export function oneClickMessage(l: {
  name: string | null;
  phone: string;
  productName: string;
  sku: string;
  size: string;
  qty: number;
  price: number;
}): string {
  return [
    "<b>Купити в один клік</b>",
    `${h(l.name ?? "—")} · ${h(l.phone)}`,
    "",
    `${h(l.productName)}${l.size ? ` (${h(l.size)})` : ""}`,
    `Код: ${h(l.sku)} · ${l.qty} шт × ${formatPrice(l.price)}`,
    "",
    "Передзвоніть клієнту. Залишок не списано.",
  ].join("\n");
}

export function contactMessage(c: { name: string; contact: string; message: string }): string {
  return ["<b>Повідомлення з сайту</b>", `${h(c.name)} · ${h(c.contact)}`, "", h(c.message)].join(
    "\n",
  );
}

export function wholesaleMessage(w: {
  company: string;
  name: string;
  phone: string;
  email: string;
  items: string;
  comment: string;
}): string {
  return [
    "<b>Запит на гуртову пропозицію</b>",
    ...(w.company ? [h(w.company)] : []),
    `${h(w.name)} · ${h(w.phone)}${w.email ? ` · ${h(w.email)}` : ""}`,
    "",
    h(w.items),
    ...(w.comment ? ["", `Коментар: ${h(w.comment)}`] : []),
  ].join("\n");
}
