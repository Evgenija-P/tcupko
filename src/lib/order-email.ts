import "server-only";
import { contacts } from "@/constants/contacts";
import { formatPrice } from "./format";
import { deliveryLabel, orderNumber, payments, type Carrier, type Payment } from "./order";
import type { PaymentDetails } from "./nbu-qr";
import { escapeHtml as h } from "./telegram";

type OrderForEmail = {
  id: number;
  firstName: string;
  email: string;
  carrier: Carrier;
  delivery: Record<string, string>;
  payment: Payment;
  subtotal: number;
  discount: number;
  total: number;
  shipDate: string | null;
  payUntil: Date | null;
  items: { name: string; size: string; qty: number; price: number }[];
};

const when = new Intl.DateTimeFormat("uk-UA", {
  dateStyle: "long",
  timeStyle: "short",
  timeZone: "Europe/Kyiv",
});
const day = new Intl.DateTimeFormat("uk-UA", { dateStyle: "long", timeZone: "UTC" });

/** Subject, HTML and plain text of the order confirmation. Every dynamic string is escaped. */
export function orderEmail(o: OrderForEmail, pay: PaymentDetails | null, orderUrl: string) {
  const number = orderNumber(o.id);
  const delivery = deliveryLabel(o.carrier, o.delivery);
  const payLabel = payments.find((p) => p.id === o.payment)!.label;

  const payLines: [string, string][] = [];
  let payNote: string;
  if (o.payment === "iban") {
    payNote = o.payUntil
      ? `Оплатіть до ${when.format(o.payUntil)} — інакше замовлення скасується.`
      : "Оплатіть протягом 48 годин — інакше замовлення скасується.";
    if (pay) {
      payLines.push(
        ["Отримувач", pay.recipient],
        ["IBAN", pay.iban],
        ["РНОКПП", pay.taxId],
        ["Сума", `${pay.amount} ₴`],
        ["Призначення платежу", pay.purpose],
      );
    }
  } else if (o.payment === "cod") {
    payNote =
      "Оплата при отриманні у відділенні Нової пошти. Комісію перевізника сплачує покупець.";
  } else {
    payNote = "Оплата готівкою під час самовивозу.";
  }

  const shipNote = o.shipDate
    ? `Відправимо: ${day.format(new Date(o.shipDate))}.`
    : o.carrier === "pickup"
      ? "Час і місце самовивозу узгодимо телефоном."
      : "Відправимо найближчою середою або суботою після оплати.";

  const itemRows = o.items.map((i) => ({
    name: `${i.name}${i.size ? ` (${i.size})` : ""}`,
    qty: `${i.qty} шт × ${formatPrice(i.price)}`,
    sum: formatPrice(i.price * i.qty),
  }));

  const td = "padding:6px 0;border-bottom:1px solid #e7e5e4;font-size:14px;vertical-align:top;";
  const html = `<!doctype html>
<html lang="uk"><body style="margin:0;background:#f5f5f4;font-family:Arial,Helvetica,sans-serif;color:#1c1917;">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0"><tr><td align="center" style="padding:24px 12px;">
<table role="presentation" width="560" cellpadding="0" cellspacing="0" style="max-width:560px;background:#ffffff;border-radius:12px;padding:24px;">
<tr><td>
<p style="margin:0 0 4px;font-size:22px;font-weight:bold;">Дякуємо, ${h(o.firstName)}!</p>
<p style="margin:0 0 16px;font-size:16px;">Ваше замовлення <b>№${number}</b> оформлено.</p>
<table role="presentation" width="100%" cellpadding="0" cellspacing="0">
${itemRows.map((r) => `<tr><td style="${td}">${h(r.name)}<br><span style="color:#57534e;">${h(r.qty)}</span></td><td style="${td}text-align:right;white-space:nowrap;">${h(r.sum)}</td></tr>`).join("\n")}
<tr><td style="${td}">Товари</td><td style="${td}text-align:right;">${formatPrice(o.subtotal)}</td></tr>
${o.discount > 0 ? `<tr><td style="${td}">Знижка</td><td style="${td}text-align:right;">−${formatPrice(o.discount)}</td></tr>` : ""}
<tr><td style="padding:10px 0;font-size:16px;font-weight:bold;">До сплати</td><td style="padding:10px 0;font-size:16px;font-weight:bold;text-align:right;">${formatPrice(o.total)}</td></tr>
</table>
<p style="margin:8px 0 0;font-size:13px;color:#57534e;">Доставка оплачується окремо, за тарифами перевізника.</p>
<p style="margin:16px 0 4px;font-size:14px;"><b>Доставка:</b> ${h(delivery)}</p>
<p style="margin:0 0 16px;font-size:14px;">${h(shipNote)}</p>
<p style="margin:0 0 4px;font-size:14px;"><b>Оплата:</b> ${h(payLabel)}</p>
<p style="margin:0 0 8px;font-size:14px;">${h(payNote)}</p>
${payLines.length ? `<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:#f5f5f4;border-radius:8px;padding:12px;margin:0 0 8px;">${payLines.map(([k, v]) => `<tr><td style="padding:4px 12px;font-size:12px;color:#57534e;width:140px;">${h(k)}</td><td style="padding:4px 12px;font-size:14px;font-weight:bold;word-break:break-all;">${h(v)}</td></tr>`).join("")}</table>` : ""}
${o.payment === "iban" ? `<p style="margin:0 0 16px;font-size:14px;">QR-код для оплати в застосунку банку — на сторінці замовлення:<br><a href="${h(orderUrl)}" style="color:#c2410c;">${h(orderUrl)}</a></p>` : ""}
<hr style="border:none;border-top:1px solid #e7e5e4;margin:16px 0;">
<p style="margin:0;font-size:13px;color:#57534e;">Питання? Телефон ${h(contacts.phone)} (${h(contacts.hours)}) або відповідайте на цей лист.<br>${h(contacts.legal)}</p>
</td></tr></table></td></tr></table></body></html>`;

  const text = [
    `Дякуємо, ${o.firstName}!`,
    `Ваше замовлення №${number} оформлено.`,
    "",
    ...itemRows.map((r) => `- ${r.name}: ${r.qty} = ${r.sum}`),
    `Товари: ${formatPrice(o.subtotal)}`,
    ...(o.discount > 0 ? [`Знижка: −${formatPrice(o.discount)}`] : []),
    `До сплати: ${formatPrice(o.total)}`,
    "Доставка оплачується окремо, за тарифами перевізника.",
    "",
    `Доставка: ${delivery}`,
    shipNote,
    "",
    `Оплата: ${payLabel}`,
    payNote,
    ...payLines.map(([k, v]) => `${k}: ${v}`),
    ...(o.payment === "iban" ? ["", `QR-код для оплати: ${orderUrl}`] : []),
    "",
    `Питання? ${contacts.phone} (${contacts.hours}) або відповідайте на цей лист.`,
    contacts.legal,
  ].join("\n");

  return { subject: `Замовлення №${number} оформлено — Цупко`, html, text };
}
