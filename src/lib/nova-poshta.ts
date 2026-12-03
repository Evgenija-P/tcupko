import "server-only";

/** Nova Poshta address lookup. `null` = unavailable → the form falls back to free text. */

export type NpOption = { ref: string; label: string };
export type OfficeKind = "branch" | "postomat";

const URL = "https://api.novaposhta.ua/v2.0/json/";
const TIMEOUT_MS = 5000;
const TTL_MS = 60 * 60 * 1000;
const cache = new Map<string, { at: number; data: unknown }>();

async function call<T>(calledMethod: string, methodProperties: Record<string, string>) {
  const apiKey = process.env.NP_API_KEY;
  if (!apiKey) return null;

  const key = calledMethod + JSON.stringify(methodProperties);
  const hit = cache.get(key);
  if (hit && Date.now() - hit.at < TTL_MS) return hit.data as T[];

  try {
    const res = await fetch(URL, {
      method: "POST",
      headers: { "content-type": "application/json" },
      body: JSON.stringify({ apiKey, modelName: "Address", calledMethod, methodProperties }),
      signal: AbortSignal.timeout(TIMEOUT_MS),
    });
    const body = (await res.json()) as { success?: boolean; data?: T[]; errors?: unknown };
    if (!res.ok || !body.success || !body.data) {
      console.error(`Nova Poshta ${calledMethod} failed`, res.status, body.errors);
      return null;
    }
    if (cache.size > 500) cache.clear();
    cache.set(key, { at: Date.now(), data: body.data });
    return body.data;
  } catch (error) {
    console.error(`Nova Poshta ${calledMethod} failed: ${(error as Error).message}`);
    return null;
  }
}

export async function searchCities(query: string): Promise<NpOption[] | null> {
  const data = await call<{ Ref: string; Description: string; AreaDescription: string }>(
    "getCities",
    { FindByString: query, Limit: "20" },
  );
  return (
    data?.map((c) => ({
      ref: c.Ref,
      label: c.AreaDescription ? `${c.Description}, ${c.AreaDescription} обл.` : c.Description,
    })) ?? null
  );
}

export async function searchOffices(
  cityRef: string,
  kind: OfficeKind,
  query: string,
): Promise<NpOption[] | null> {
  const data = await call<{ Ref: string; Description: string; CategoryOfWarehouse: string }>(
    "getWarehouses",
    {
      CityRef: cityRef,
      FindByString: query,
      Limit: "50",
      Page: "1",
      ...(kind === "postomat" && { CategoryOfWarehouse: "Postomat" }),
    },
  );
  return (
    data
      ?.filter((w) => (w.CategoryOfWarehouse === "Postomat") === (kind === "postomat"))
      .map((w) => ({ ref: w.Ref, label: w.Description })) ?? null
  );
}
