import { DISCOUNT_MIN_QTY, DISCOUNT_MIN_SUBTOTAL, DISCOUNT_PERCENT } from "@/constants/pricing";

/** The one pricing function: cart page (display) and order (server, from DB prices). */
export type PricedLine = { productId: number; price: number; qty: number; isMarkdown: boolean };

export type CartTotals = {
  count: number;
  subtotal: number; // kopecks
  discount: number;
  total: number;
  /** Kopecks still missing to the subtotal threshold; 0 when the discount applies. */
  toThreshold: number;
  /** Units per product (all sizes together) among non-markdown lines — for the "15 шт" rule. */
  qtyByProduct: Map<number, number>;
};

/**
 * 10 % off the non-markdown part of the order if any product has ≥ 15 units OR the
 * non-markdown subtotal is ≥ 3500 ₴. Markdown prices are final: they neither get the discount
 * nor count towards the thresholds. One discount, never stacked.
 */
export function priceCart(lines: PricedLine[]): CartTotals {
  let subtotal = 0;
  let eligible = 0;
  let count = 0;
  const qtyByProduct = new Map<number, number>();
  for (const l of lines) {
    subtotal += l.price * l.qty;
    count += l.qty;
    if (l.isMarkdown) continue;
    eligible += l.price * l.qty;
    qtyByProduct.set(l.productId, (qtyByProduct.get(l.productId) ?? 0) + l.qty);
  }
  const byQty = [...qtyByProduct.values()].some((q) => q >= DISCOUNT_MIN_QTY);
  const applies = eligible > 0 && (byQty || eligible >= DISCOUNT_MIN_SUBTOTAL);
  const discount = applies ? Math.round((eligible * DISCOUNT_PERCENT) / 100) : 0;
  return {
    count,
    subtotal,
    discount,
    total: subtotal - discount,
    toThreshold: applies || eligible === 0 ? 0 : DISCOUNT_MIN_SUBTOTAL - eligible,
    qtyByProduct,
  };
}
