import { formatPrice } from "@/lib/format";
import { SumRow } from "./SumRow";

type Line = { key: number; name: string; size: string; qty: number; price: number };

type Props = {
  lines: Line[];
  /** `discount` only on orders placed while the order discount existed */
  totals: { count: number; subtotal: number; discount?: number; total: number };
  delivery: string;
};

/** Figma "Закріплений підсумок замовлення": checkout and "order placed". */
export function OrderSummary({ lines, totals, delivery }: Props) {
  return (
    <aside
      aria-label="Підсумок"
      className="flex shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-sticky lg:sticky lg:top-6 lg:w-[400px]"
    >
      <h2 className="text-xl font-semibold">Ваше замовлення</h2>
      <ul className="flex flex-col gap-4">
        {lines.map((l) => (
          <li key={l.key} className="text-sm">
            {l.name}
            {l.size && ` (${l.size})`} · {l.qty} шт × {formatPrice(l.price)}
          </li>
        ))}
      </ul>
      <hr className="border-line-subtle" />
      <SumRow label={`Товари (${totals.count})`} value={formatPrice(totals.subtotal)} />
      {!!totals.discount && <SumRow label="Знижка" value={`−${formatPrice(totals.discount)}`} />}
      <div className="flex flex-col gap-1 text-sm">
        <p className="text-ink-muted">Доставка</p>
        <p>за тарифами перевізника</p>
      </div>
      <hr className="border-line-subtle" />
      <div className="flex items-center gap-4">
        <p className="flex-1 font-medium">До сплати</p>
        <p className="text-xl font-bold whitespace-nowrap">{formatPrice(totals.total)}</p>
      </div>
      <p className="text-xs text-ink-muted">Доставка оплачується окремо.</p>
      <p className="text-xs text-ink-muted">{delivery}</p>
    </aside>
  );
}
