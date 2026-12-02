import "server-only";
import { getDb } from "@/db";
import { products } from "@/db/schema";
import { available, getCategoryTree } from "./catalog";

/** Public, in-stock products and non-empty categories: the same rule the pages use. */
export async function getSitemapEntries() {
  const [rows, tree] = await Promise.all([
    getDb().select({ slug: products.slug }).from(products).where(available),
    getCategoryTree(),
  ]);
  const categories = tree
    .flatMap((root) => [root, ...root.children])
    .filter((c) => c.productCount > 0);
  return {
    products: rows.map((r) => r.slug),
    categories: categories.map((c) => c.slug),
  };
}
