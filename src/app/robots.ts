import type { MetadataRoute } from "next";
import { SITE_URL } from "@/constants/site";

// Service pages are noindex as well (see their metadata); robots only saves crawl budget.
export default function robots(): MetadataRoute.Robots {
  return {
    rules: {
      userAgent: "*",
      allow: "/",
      disallow: ["/cart", "/checkout", "/search", "/favorites"],
    },
    sitemap: `${SITE_URL}/sitemap.xml`,
  };
}
