import type { Metadata } from "next";
import { Container } from "@/components/base/Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { CartView } from "./CartView";

export const metadata: Metadata = {
  title: "Кошик",
  robots: { index: false },
};

export default function CartPage() {
  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Кошик" }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Кошик</h1>
        <CartView />
      </Container>
    </main>
  );
}
