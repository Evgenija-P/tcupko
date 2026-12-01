/** Parcels leave on Wednesday and Saturday; the cut-off is 11:00 Europe/Kyiv. */
const SHIP_DAYS = [3, 6];
const CUTOFF_HOUR = 11;

const kyiv = new Intl.DateTimeFormat("en-CA", {
  timeZone: "Europe/Kyiv",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  hourCycle: "h23",
});

/** The next shipping day for an order placed at `now`, as "YYYY-MM-DD". */
export function nextShipDate(now: Date): string {
  const p = Object.fromEntries(kyiv.formatToParts(now).map((x) => [x.type, x.value]));
  const date = new Date(Date.UTC(Number(p.year), Number(p.month) - 1, Number(p.day)));
  if (Number(p.hour) >= CUTOFF_HOUR) date.setUTCDate(date.getUTCDate() + 1);
  while (!SHIP_DAYS.includes(date.getUTCDay())) date.setUTCDate(date.getUTCDate() + 1);
  return date.toISOString().slice(0, 10);
}
