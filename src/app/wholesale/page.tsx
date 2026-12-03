import type { Metadata } from "next";
import { Package } from "lucide-react";
import { Container } from "@/components/base/Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { DISCOUNT_MIN_QTY, DISCOUNT_MIN_SUBTOTAL, DISCOUNT_PERCENT } from "@/constants/pricing";
import { formatPrice } from "@/lib/format";
import { WholesaleForm } from "./WholesaleForm";

export const metadata: Metadata = {
  title: "Оптовим покупцям",
  description:
    "Гуртова співпраця з компаніями та ФОП: надішліть перелік товарів і обсяги, і ми підготуємо пропозицію.",
  alternates: { canonical: "/wholesale" },
};

const benefits = [
  {
    title: `Знижка ${DISCOUNT_PERCENT} %`,
    text: `від ${DISCOUNT_MIN_QTY} шт одного товару або від ${formatPrice(DISCOUNT_MIN_SUBTOTAL)} у замовленні`,
  },
  {
    title: "В наявності на складі",
    text: "Залишки видно на сторінці кожного товару",
  },
  // TODO(власниця): «Документи для бізнесу» — перелік супровідних документів
];

export default function WholesalePage() {
  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Оптовим покупцям" }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Оптовим покупцям</h1>
        <p className="max-w-[664px]">
          Співпраця з компаніями та ФОП. Залиште перелік товарів і потрібні обсяги, і ми підготуємо
          пропозицію.
        </p>

        <section aria-labelledby="benefits" className="flex flex-col gap-4">
          <h2 id="benefits" className="text-2xl font-bold lg:text-h2">
            Переваги співпраці
          </h2>
          <ul className="flex flex-col gap-4">
            {benefits.map((b) => (
              <li key={b.title} className="flex items-start gap-4">
                <span className="flex size-12 shrink-0 items-center justify-center rounded-full bg-accent-subtle text-accent">
                  <Package className="size-6" aria-hidden />
                </span>
                <div>
                  <p className="font-medium">{b.title}</p>
                  <p className="text-sm text-ink-muted">{b.text}</p>
                </div>
              </li>
            ))}
          </ul>
          {/* TODO(власниця): мінімальне замовлення, порядок розрахунку гуртової ціни, умови співпраці */}
        </section>

        <section aria-labelledby="request" className="flex flex-col gap-4">
          <h2 id="request" className="text-2xl font-bold lg:text-h2">
            Запит на гуртову пропозицію
          </h2>
          <WholesaleForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY ?? ""} />
        </section>
      </Container>
    </main>
  );
}
