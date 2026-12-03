import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/site";
import { getSitemapEntries } from "@/db/queries/sitemap";

// Read from D1 per request: there is no DB binding at build time.
export const dynamic = "force-dynamic";

// Only public, 200, canonical, indexable pages. Service pages (cart, checkout, search,
// favorites) are noindex and stay out.
const staticPaths = [
  "/",
  "/catalog",
  "/about",
  "/delivery",
  "/returns",
  "/contacts",
  "/wholesale",
  "/offer",
  "/privacy",
];

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const { products, categories } = await getSitemapEntries();
  const paths = [
    ...staticPaths,
    ...categories.map((s) => `/catalog/${s}`),
    ...products.map((s) => `/product/${s}`),
  ];
  return paths.map((p) => ({ url: p === "/" ? SITE_URL : `${SITE_URL}${p}` }));
}
