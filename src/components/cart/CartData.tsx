"use client";

import { Suspense, use, useState, useSyncExternalStore, type ReactNode } from "react";
import { getCartItems } from "@/app/cart/actions";
import type { CartItem } from "@/db/queries/cart";
import { type CartLine, reconcileCart, useCart } from "@/lib/cart";
import type { Row } from "./CartRow";

const noop = () => () => {};
const loading = <p className="text-ink-muted">Завантаження…</p>;

type Props = {
  empty: ReactNode;
  children: (rows: Row[], recheck: () => void) => ReactNode;
};

/** Joins the browser cart with fresh names, prices and stock from the DB. */
export function CartData({ empty, children }: Props) {
  // the cart lives in localStorage: render nothing cart-specific until hydrated
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const lines = useCart();
  // one request per set of variants (quantities change locally); fresh stock on every visit
  const [requests, setRequests] = useState(() => new Map<string, Promise<CartItem[]>>());

  if (!hydrated) return loading;
  if (!lines.length) return empty;

  const ids = lines.map((l) => l.variantId).sort((a, b) => a - b);
  const key = ids.join(",");
  if (!requests.has(key)) {
    requests.set(
      key,
      getCartItems(ids).then((items) => {
        reconcileCart(new Map(items.map((i) => [i.variantId, { stock: i.stock, name: i.name }])));
        return items;
      }),
    );
  }

  return (
    <Suspense fallback={loading}>
      <Joined promise={requests.get(key)!} lines={lines} empty={empty}>
        {(rows) => children(rows, () => setRequests(new Map()))}
      </Joined>
    </Suspense>
  );
}

function Joined({
  promise,
  lines,
  empty,
  children,
}: {
  promise: Promise<CartItem[]>;
  lines: CartLine[];
  empty: ReactNode;
  children: (rows: Row[]) => ReactNode;
}) {
  const byId = new Map(use(promise).map((i) => [i.variantId, i]));
  const rows: Row[] = lines.flatMap((l) => {
    const item = byId.get(l.variantId);
    return item && item.stock > 0 ? [{ ...item, qty: Math.min(l.qty, item.stock) }] : [];
  });
  return rows.length ? children(rows) : empty;
}
