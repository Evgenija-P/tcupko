import type { Metadata } from "next";
import Image from "next/image";
import { notFound } from "next/navigation";
import { CircleCheck } from "lucide-react";
import { Container } from "@/components/base/Container";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { ButtonLink } from "@/components/ui/Button";
import { CopyButton } from "@/components/ui/CopyButton";
import { contacts } from "@/constants/contacts";
import { getOrder } from "@/db/queries/order";
import { formatPrice } from "@/lib/format";
import { deliveryLabel, orderNumber, payments } from "@/lib/order";

export const metadata: Metadata = {
  title: "Замовлення оформлено",
  robots: { index: false },
};

const shipDay = new Intl.DateTimeFormat("uk-UA", {
  weekday: "long",
  day: "numeric",
  month: "long",
  timeZone: "UTC",
});

export default async function OrderDonePage({ params }: PageProps<"/checkout/done/[token]">) {
  const { token } = await params;
  const data = await getOrder(token);
  if (!data) notFound();
  const { order, items } = data;
  const number = orderNumber(order.id);
  const count = items.reduce((n, i) => n + i.qty, 0);
  const delivery = deliveryLabel(order.carrier, order.delivery);

  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Оформлення" }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Замовлення оформлено</h1>
        <div className="flex flex-col gap-3">
          <CircleCheck className="size-12" aria-hidden />
          <p className="text-2xl font-semibold">Дякуємо! Замовлення №{number} оформлено</p>
          <p className="text-ink-muted">Ми отримали ваше замовлення та починаємо його обробку.</p>
        </div>

        <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
          <div className="flex min-w-0 flex-1 flex-col gap-6">
            <section className="flex flex-col gap-3 rounded-xl bg-surface p-6">
              <h2 className="text-xl font-semibold">Отримувач і доставка</h2>
              <p>
                {order.firstName} {order.lastName}
              </p>
              <p className="text-sm">
                {order.phone} · {order.email}
              </p>
              <hr className="border-line-subtle" />
              <p>{delivery}</p>
              {order.carrier === "pickup" ? (
                <p className="text-sm text-ink-muted">{contacts.pickup}</p>
              ) : (
                <p className="text-sm text-ink-muted">Доставка — за тарифами перевізника</p>
              )}
              {order.shipDate && (
                <p className="text-sm">Відправимо: {shipDay.format(new Date(order.shipDate))}</p>
              )}
              <p className="text-sm">
                {payments.find((p) => p.id === order.payment)!.label} · {formatPrice(order.total)}
              </p>
            </section>

            {order.payment === "iban" && <Requisites total={order.total} number={number} />}

            <section className="flex flex-col gap-4">
              <h2 className="text-xl font-semibold">Склад замовлення · {count} шт</h2>
              <ul className="flex flex-col gap-4">
                {items.map((i) => (
                  <li key={i.id} className="flex gap-4 rounded-xl border border-line-subtle p-4">
                    <span className="relative size-20 shrink-0 overflow-hidden rounded-lg bg-surface">
                      {i.imagePath && (
                        <Image
                          src={`/products/${i.imagePath}`}
                          alt=""
                          fill
                          sizes="80px"
                          className="object-contain"
                        />
                      )}
                    </span>
                    <div className="flex min-w-0 flex-1 flex-col gap-1">
                      <p className="font-medium">{i.name}</p>
                      <p className="text-xs text-ink-muted">
                        Код: {i.sku}
                        {i.size && ` · Розмір: ${i.size}`}
                      </p>
                      <p className="text-sm">
                        {i.qty} шт × {formatPrice(i.price)}
                      </p>
                    </div>
                    <p className="self-end text-xl font-bold whitespace-nowrap">
                      {formatPrice(i.price * i.qty)}
                    </p>
                  </li>
                ))}
              </ul>
            </section>

            <ButtonLink href="/catalog">Перейти до каталогу</ButtonLink>
          </div>
          <OrderSummary
            lines={items.map((i) => ({ ...i, key: i.id }))}
            totals={{ count, ...order }}
            delivery={delivery}
          />
        </div>
      </Container>
    </main>
  );
}

/** Bank details come from secrets; without them the owner sends them by hand. */
function Requisites({ total, number }: { total: number; number: number }) {
  const { SHOP_IBAN, SHOP_RECIPIENT, SHOP_TAX_ID } = process.env;
  const rows =
    SHOP_IBAN && SHOP_RECIPIENT && SHOP_TAX_ID
      ? [
          ["Отримувач", SHOP_RECIPIENT],
          ["IBAN", SHOP_IBAN],
          ["РНОКПП", SHOP_TAX_ID],
          ["Сума", (total / 100).toFixed(2)],
          ["Призначення", `Замовлення №${number}`],
        ]
      : [];

  return (
    <section className="flex flex-col gap-3 rounded-xl bg-surface p-6">
      <h2 className="text-xl font-semibold">Реквізити для оплати</h2>
      {rows.length ? (
        <>
          <p className="text-sm text-ink-muted">Оплатіть протягом 48 годин.</p>
          <dl className="flex flex-col gap-2">
            {rows.map(([label, value]) => (
              <div key={label} className="flex items-center gap-3">
                <div className="min-w-0 flex-1">
                  <dt className="text-xs text-ink-muted">{label}</dt>
                  <dd className="font-medium break-all">{value}</dd>
                </div>
                <CopyButton value={value} label={label} />
              </div>
            ))}
          </dl>
        </>
      ) : (
        <p>Реквізити надішлемо вам після підтвердження замовлення.</p>
      )}
    </section>
  );
}
