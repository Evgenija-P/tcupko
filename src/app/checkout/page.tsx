import type { Metadata } from "next";
import { Container } from "@/components/base/Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { CheckoutForm } from "./CheckoutForm";

export const metadata: Metadata = {
  title: "Оформлення замовлення",
  robots: { index: false },
};

export default function CheckoutPage() {
  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-6 lg:gap-8">
        <Breadcrumbs
          items={[
            { label: "Головна", href: "/" },
            { label: "Кошик", href: "/cart" },
            { label: "Оформлення" },
          ]}
        />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Оформлення замовлення</h1>
        <CheckoutForm turnstileSiteKey={process.env.TURNSTILE_SITE_KEY ?? ""} />
      </Container>
    </main>
  );
}
