/** The one pricing function: cart page (display) and order (server, from DB prices). */
export type PricedLine = { price: number; qty: number };

export type CartTotals = {
  count: number;
  subtotal: number; // kopecks
  total: number;
};

/** No order discounts: the total is the sum of the lines. */
export function priceCart(lines: PricedLine[]): CartTotals {
  let subtotal = 0;
  let count = 0;
  for (const l of lines) {
    subtotal += l.price * l.qty;
    count += l.qty;
  }
  return { count, subtotal, total: subtotal };
}
