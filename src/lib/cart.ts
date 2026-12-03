"use client";

import { useSyncExternalStore } from "react";
import { createLocalStore } from "./local-store";

/** Only ids and quantities live in the browser; prices are always taken from the DB. */
export type CartLine = { variantId: number; qty: number };

const EMPTY: CartLine[] = [];
const store = createLocalStore<CartLine[]>("tcupko:cart", EMPTY);

export const useCart = store.useValue;

/** Adds `qty` of a variant, never above `max` (its stock). Returns the resulting quantity. */
export function addToCart(variantId: number, max: number, qty = 1): number {
  const lines = store.read();
  const current = lines.find((l) => l.variantId === variantId)?.qty ?? 0;
  const next = Math.min(current + qty, max);
  store.write(
    current
      ? lines.map((l) => (l.variantId === variantId ? { ...l, qty: next } : l))
      : [...lines, { variantId, qty: next }],
  );
  return next;
}

/** The visitor touched the line → its stock-change note is no longer news. */
function forgetChange(variantId: number) {
  if (notices.some((n) => n.variantId === variantId)) {
    setNotices(notices.filter((n) => n.variantId !== variantId));
  }
}

export function setCartQty(variantId: number, qty: number) {
  store.write(store.read().map((l) => (l.variantId === variantId ? { ...l, qty } : l)));
  forgetChange(variantId);
}

export function removeFromCart(variantId: number) {
  store.write(store.read().filter((l) => l.variantId !== variantId));
  forgetChange(variantId);
}

/** A line whose quantity was cut to the stock the server reported; `now = 0` → removed. */
export type StockChange = { variantId: number; name: string | null; was: number; now: number };

/**
 * Cuts quantities to `stock` (variantId → units available; missing = gone) and remembers what
 * changed so the cart can explain it. Runs when fresh stock arrives, not during render.
 */
export function reconcileCart(stock: Map<number, { stock: number; name: string }>) {
  const changes: StockChange[] = [];
  const next: CartLine[] = [];
  for (const l of store.read()) {
    const s = stock.get(l.variantId);
    const now = Math.min(l.qty, s?.stock ?? 0);
    if (now !== l.qty)
      changes.push({ variantId: l.variantId, name: s?.name ?? null, was: l.qty, now });
    if (now > 0) next.push({ ...l, qty: now });
  }
  if (!changes.length) return;
  store.write(next);
  setNotices([
    ...notices.filter((n) => !changes.some((c) => c.variantId === n.variantId)),
    ...changes,
  ]);
}

// Stock-change notices live in memory for this tab (until dismissed or reload).
let notices: StockChange[] = [];
const noticeListeners = new Set<() => void>();
function setNotices(next: StockChange[]) {
  notices = next;
  noticeListeners.forEach((l) => l());
}
const subscribeNotices = (l: () => void) => {
  noticeListeners.add(l);
  return () => void noticeListeners.delete(l);
};
const NONE: StockChange[] = [];

export function useStockChanges(): StockChange[] {
  return useSyncExternalStore(
    subscribeNotices,
    () => notices,
    () => NONE,
  );
}

export const dismissStockChanges = () => setNotices([]);

export const clearCart = () => store.write([]);
