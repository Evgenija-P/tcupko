"use client";

import { Package } from "lucide-react";
import { CartData } from "@/components/cart/CartData";
import { CartRow, type Row } from "@/components/cart/CartRow";
import { StockNotice } from "@/components/cart/StockNotice";
import { SumRow } from "@/components/cart/SumRow";
import { ButtonLink } from "@/components/ui/Button";
import { DISCOUNT_MIN_QTY, DISCOUNT_PERCENT } from "@/constants/pricing";
import { type StockChange, useStockChanges } from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { pluralUk } from "@/lib/plural";
import { priceCart } from "@/lib/pricing";

export function CartView() {
  const changes = useStockChanges();
  return (
    <CartData
      empty={
        <>
          <StockNotice changes={changes} />
          <Empty />
        </>
      }
    >
      {(rows) => <Cart rows={rows} changes={changes} />}
    </CartData>
  );
}

function Cart({ rows, changes }: { rows: Row[]; changes: StockChange[] }) {
  const totals = priceCart(rows);
  const hasMarkdown = rows.some((r) => r.isMarkdown);

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <section aria-label="Товари у кошику" className="flex min-w-0 flex-1 flex-col gap-6">
        <p className="text-ink-muted">
          {pluralUk(rows.length, ["вид товару", "види товарів", "видів товарів"])} · {totals.count}{" "}
          шт
        </p>
        <StockNotice changes={changes} />
        <ul className="flex flex-col gap-4">
          {rows.map((r) => (
            <CartRow
              key={r.variantId}
              row={r}
              change={changes.find((c) => c.variantId === r.variantId && c.now > 0)}
              qtyHint={qtyHint(r, totals.discount > 0, totals.qtyByProduct)}
            />
          ))}
        </ul>
        <ButtonLink href="/catalog" variant="secondary" className="w-full">
          Продовжити покупки
        </ButtonLink>
      </section>

      <aside
        aria-label="Підсумок"
        className="flex shrink-0 flex-col gap-4 rounded-xl bg-surface p-6 shadow-sticky lg:sticky lg:top-6 lg:w-[400px]"
      >
        <h2 className="text-xl font-semibold">Ваше замовлення</h2>
        <SumRow label={`Товари (${totals.count})`} value={formatPrice(totals.subtotal)} />
        {totals.discount > 0 ? (
          <SumRow label="Знижка" value={`−${formatPrice(totals.discount)}`} />
        ) : (
          totals.toThreshold > 0 && (
            <p className="text-sm text-ink-accent">
              До знижки {DISCOUNT_PERCENT}% — ще {formatPrice(totals.toThreshold)} або{" "}
              {DISCOUNT_MIN_QTY} шт одного товару
            </p>
          )
        )}
        <div className="flex flex-col gap-1 text-sm">
          <p className="text-ink-muted">Доставка</p>
          <p>за тарифами перевізника</p>
        </div>
        <hr className="border-line-subtle" />
        <div className="flex items-center gap-4">
          <p className="flex-1 font-medium">До сплати</p>
          <p className="text-xl font-bold whitespace-nowrap">{formatPrice(totals.total)}</p>
        </div>
        <p className="text-xs text-ink-muted">
          Знижку {DISCOUNT_PERCENT}% враховано один раз; доставка оплачується окремо.
          {hasMarkdown && " Уцінені товари — за остаточною ціною, без знижки."}
        </p>
        <ButtonLink href="/checkout" className="w-full">
          Оформити замовлення
        </ButtonLink>
      </aside>
    </div>
  );
}

/** "Add N more → 10 % off" on a line close to the per-product threshold. */
function qtyHint(r: Row, discounted: boolean, qtyByProduct: Map<number, number>) {
  if (discounted || r.isMarkdown) return null;
  const missing = DISCOUNT_MIN_QTY - (qtyByProduct.get(r.productId) ?? 0);
  if (missing <= 0 || missing > 5 || r.stock - r.qty < missing) return null;
  return `Додайте ще ${missing} шт — знижка ${DISCOUNT_PERCENT}% на все замовлення`;
}

function Empty() {
  return (
    <div className="flex min-h-[480px] items-center justify-center">
      <div className="flex max-w-[480px] flex-col items-center gap-4 px-6 py-12 text-center">
        <span className="flex size-20 items-center justify-center rounded-full bg-accent-subtle">
          <Package className="size-10 text-accent" aria-hidden />
        </span>
        <p className="text-xl font-semibold">Кошик порожній</p>
        <p className="text-ink-muted">
          Додайте засоби захисту та все необхідне для роботи з нашого каталогу.
        </p>
        <ButtonLink href="/catalog">Перейти до каталогу</ButtonLink>
      </div>
    </div>
  );
}
