import type { Metadata } from "next";
import { InfoPage } from "@/components/base/InfoPage";
import { contacts } from "@/constants/contacts";

export const metadata: Metadata = {
  title: "Контакти",
  description: "Телефон, email, графік роботи та адреса самовивозу магазину «Цупко» у Дніпрі.",
  alternates: { canonical: "/contacts" },
};

export default function ContactsPage() {
  return (
    <InfoPage title="Контакти">
      <dl className="flex flex-col gap-4">
        <div>
          <dt className="text-sm text-ink-muted">Телефон</dt>
          <dd>
            <a href={contacts.phoneHref}>{contacts.phone}</a>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Графік роботи</dt>
          <dd>{contacts.hours}</dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Email</dt>
          <dd>
            <a href={`mailto:${contacts.email}`}>{contacts.email}</a>
          </dd>
        </div>
        <div>
          <dt className="text-sm text-ink-muted">Самовивіз</dt>
          <dd>{contacts.pickup.replace(/^Самовивіз:\s*/, "")}</dd>
        </div>
      </dl>
      <p className="text-sm text-ink-muted">{contacts.legal}</p>
      {/* TODO(feat/static-pages): contact form (name, phone, message) → leads; needs Turnstile */}
    </InfoPage>
  );
}
