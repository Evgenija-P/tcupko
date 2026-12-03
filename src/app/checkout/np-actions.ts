"use server";

import { type NpOption, searchCities, searchOffices } from "@/lib/nova-poshta";

const text = (v: unknown) => (typeof v === "string" ? v.trim().slice(0, 100) : "");

export async function findCities(query: unknown): Promise<NpOption[] | null> {
  const q = text(query);
  return q.length < 2 ? [] : searchCities(q);
}

export async function findOffices(
  cityRef: unknown,
  kind: unknown,
  query: unknown,
): Promise<NpOption[] | null> {
  const ref = text(cityRef);
  if (!/^[0-9a-f-]{36}$/i.test(ref)) return [];
  return searchOffices(ref, kind === "postomat" ? "postomat" : "branch", text(query));
}
