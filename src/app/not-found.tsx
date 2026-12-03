import type { Metadata } from "next";
import { Container } from "@/components/base/Container";
import { Breadcrumbs } from "@/components/catalog/Breadcrumbs";
import { CategoryTiles } from "@/components/catalog/CategoryTiles";
import { ButtonLink } from "@/components/ui/Button";
import { getCategoryTree } from "@/db/queries/catalog";

export const metadata: Metadata = { title: "Сторінку не знайдено" };

const popular = ["zakhyst-ruk", "zakhyst-ochei", "zakhyst-dykhannia", "spetsodiah"];

/** Figma "Сторінку не знайдено". Next answers with the 404 status itself. */
export default async function NotFound() {
  const tree = await getCategoryTree();
  const categories = popular.flatMap((slug) => tree.filter((c) => c.slug === slug));

  return (
    <main className="flex-1 pt-6 pb-16">
      <Container className="flex flex-col gap-8">
        <Breadcrumbs items={[{ label: "Головна", href: "/" }, { label: "Сторінку не знайдено" }]} />
        <h1 className="text-[32px] leading-10 font-bold lg:text-h1">Сторінку не знайдено</h1>

        <div className="mx-auto flex max-w-[560px] flex-col items-center gap-4 py-8 text-center lg:py-16">
          <p className="text-5xl font-bold text-ink-accent" aria-hidden>
            404
          </p>
          <h2 className="text-2xl font-bold lg:text-h2">Сторінку не знайдено</h2>
          <p>
            Можливо, посилання застаріло або адресу введено з помилкою. Поверніться на головну чи
            знайдіть потрібний товар у каталозі.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <ButtonLink href="/">На головну</ButtonLink>
            <ButtonLink href="/catalog" variant="secondary">
              До каталогу
            </ButtonLink>
          </div>
        </div>

        {categories.length > 0 && (
          <section aria-labelledby="popular" className="flex flex-col gap-4">
            <h2 id="popular" className="text-2xl font-bold lg:text-h2">
              Популярні категорії
            </h2>
            <CategoryTiles categories={categories} columns={4} />
          </section>
        )}
      </Container>
    </main>
  );
}
