"use server";

import { getCartItems as query, type CartItem } from "@/db/queries/cart";

const MAX = 100;

/** Cart ids live in the browser; names, prices and stock always come from the DB. */
export async function getCartItems(ids: unknown): Promise<CartItem[]> {
  if (!Array.isArray(ids)) return [];
  const clean = ids.filter((id): id is number => Number.isInteger(id) && id > 0).slice(0, MAX);
  return query(clean);
}
