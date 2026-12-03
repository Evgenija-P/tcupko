import type { Metadata } from "next";
import { Clock, Mail, MapPin, Phone } from "lucide-react";
import { Container } from "@/components/base/Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { contacts } from "@/constants/contacts";
import { ContactForm } from "./ContactForm";

export const metadata: Metadata = {
  title: "Контакти",
  description: "Телефон, email, графік роботи та адреса самовивозу магазину «Цупко» у Дніпрі.",
  alternates: { canonical: "/contacts" },
};

const items = [
  {
    icon: Phone,
    title: "Телефон",
    value: <a href={contacts.phoneHref}>{contacts.phone}</a>,
  },
  {
    icon: Mail,
    title: "Електронна пошта",
    value: <a href={`mailto:${contacts.email}`}>{contacts.email}</a>,
  },
  {
    icon: MapPin,
    title: "Самовивіз",
    value: contacts.pickup.replace(/^Самовивіз:\s*/, ""),
  },
  { icon: Clock, title: "Графік роботи", value: contacts.hours },
];

export default function ContactsPage() {
  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Контакти" }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Контакти</h1>
        <p>Зв’яжіться з нами з питань замовлень, доставки та співпраці.</p>

        <dl className="grid gap-6 sm:grid-cols-2 lg:max-w-3xl">
          {items.map(({ icon: Icon, title, value }) => (
            <div key={title} className="flex gap-3">
              <Icon className="size-6 shrink-0 text-accent" aria-hidden />
              <div className="flex flex-col gap-1">
                <dt className="font-medium">{title}</dt>
                <dd className="text-sm text-ink-muted [&_a]:text-ink">{value}</dd>
              </div>
            </div>
          ))}
        </dl>
        {/* TODO(власниця): карта (у макеті блок 1280×400) — потрібна адреса/координати для вбудови */}

        <section aria-labelledby="write" className="flex flex-col gap-4">
          <h2 id="write" className="text-2xl font-bold lg:text-h2">
            Напишіть нам
          </h2>
          <ContactForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY ?? ""} />
        </section>
      </Container>
    </main>
  );
}
