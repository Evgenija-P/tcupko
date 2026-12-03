// Only this host is indexed; *.workers.dev and preview URLs get noindex (see next.config.ts).
export const PRODUCTION_HOST: string | null = "tcupko.shop";
export const SITE_URL = `https://${PRODUCTION_HOST}`;
export const SITE_NAME = "Цупко";

/** The shop is selling off its remaining stock before closing (shown site-wide). */
export const CLOSING_NOTICE =
  "Розпродаж залишків: магазин закривається. Кількість обмежена, поповнення не буде.";
