import type { ReactNode } from "react";
import { Container } from "./Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";

/** Text pages (about, delivery, offer…): one H1, readable column, styled plain markup. */
export function InfoPage({ title, children }: { title: string; children: ReactNode }) {
  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: title }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">{title}</h1>
        <div className="flex max-w-3xl flex-col gap-4 leading-relaxed [&_a]:text-ink-accent [&_a]:underline [&_h2]:mt-4 [&_h2]:text-2xl [&_h2]:font-semibold [&_ol]:list-decimal [&_ol]:pl-6 [&_td]:border-b [&_td]:border-line-subtle [&_td]:px-3 [&_td]:py-2 [&_th]:border-b [&_th]:border-line [&_th]:px-3 [&_th]:py-2 [&_th]:text-left [&_ul]:list-disc [&_ul]:pl-6">
          {children}
        </div>
      </Container>
    </main>
  );
}
