"use client";

import Image from "next/image";
import Link from "next/link";
import { Suspense, use, useState, useSyncExternalStore } from "react";
import { AlertCircle, Package, Trash2, X } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { ButtonLink } from "@/components/ui/Button";
import { QtyStepper } from "@/components/ui/QtyStepper";
import { DISCOUNT_MIN_QTY, DISCOUNT_PERCENT } from "@/constants/pricing";
import type { CartItem } from "@/db/queries/cart";
import {
  type CartLine,
  type StockChange,
  dismissStockChanges,
  reconcileCart,
  removeFromCart,
  setCartQty,
  useCart,
  useStockChanges,
} from "@/lib/cart";
import { formatPrice } from "@/lib/format";
import { pluralUk } from "@/lib/plural";
import { priceCart } from "@/lib/pricing";
import { getCartItems } from "./actions";

type Row = CartItem & { qty: number };

const noop = () => () => {};
const loading = <p className="text-ink-muted">Завантаження…</p>;

export function CartView() {
  // the cart lives in localStorage: render nothing cart-specific until hydrated
  const hydrated = useSyncExternalStore(
    noop,
    () => true,
    () => false,
  );
  const lines = useCart();
  const changes = useStockChanges();
  // one request per set of variants (quantities change locally); fresh stock on every visit
  const [requests] = useState(() => new Map<string, Promise<CartItem[]>>());

  if (!hydrated) return loading;
  if (!lines.length) {
    return (
      <>
        <StockNotice changes={changes} />
        <Empty />
      </>
    );
  }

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
      <Cart promise={requests.get(key)!} lines={lines} changes={changes} />
    </Suspense>
  );
}

function Cart({
  promise,
  lines,
  changes,
}: {
  promise: Promise<CartItem[]>;
  lines: CartLine[];
  changes: StockChange[];
}) {
  const byId = new Map(use(promise).map((i) => [i.variantId, i]));
  const rows: Row[] = lines.flatMap((l) => {
    const item = byId.get(l.variantId);
    return item && item.stock > 0 ? [{ ...item, qty: Math.min(l.qty, item.stock) }] : [];
  });
  if (!rows.length) return <Empty />;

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
        {/* TODO(feat/order): /checkout */}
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

function CartRow({
  row: r,
  change,
  qtyHint,
}: {
  row: Row;
  change?: StockChange;
  qtyHint: string | null;
}) {
  const href = `/product/${r.slug}`;
  const salePercent =
    r.oldPrice && !r.isMarkdown ? Math.round((1 - r.price / r.oldPrice) * 100) : 0;
  const remove = (
    <button
      type="button"
      aria-label={`Видалити «${r.name}»`}
      onClick={() => removeFromCart(r.variantId)}
      className="flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-surface"
    >
      <Trash2 className="size-5" aria-hidden />
    </button>
  );

  return (
    <li className="flex flex-col gap-3 rounded-xl border border-line-subtle p-4">
      <div className="flex items-start gap-4">
        <Link
          href={href}
          className="relative size-28 shrink-0 overflow-hidden rounded-lg bg-surface"
          tabIndex={-1}
          aria-hidden
        >
          {r.image && (
            <Image src={r.image.src} alt="" fill sizes="112px" className="object-contain" />
          )}
        </Link>
        <div className="flex min-w-0 flex-1 flex-col gap-2">
          <Link href={href} className="font-medium hover:text-ink-accent">
            {r.name}
          </Link>
          <p className="text-xs text-ink-muted">
            Код: {r.sku}
            {r.size && ` · Розмір: ${r.size}`}
          </p>
          <p className="text-sm">{formatPrice(r.price)} / шт</p>
          {r.oldPrice && (
            <p className="flex flex-wrap items-center gap-2 text-sm text-ink-muted">
              <s>{formatPrice(r.oldPrice)}</s>
              {r.isMarkdown ? (
                <Badge tone="markdown">Уцінка</Badge>
              ) : (
                salePercent > 0 && <Badge tone="sale">−{salePercent}%</Badge>
              )}
            </p>
          )}
          {r.isMarkdown && <p className="text-xs text-ink-muted">Ціна остаточна, без знижки</p>}
        </div>
        <span className="hidden sm:flex">{remove}</span>
      </div>

      <div className="flex items-center gap-3">
        <QtyStepper
          value={r.qty}
          max={r.stock}
          onChange={(q) => setCartQty(r.variantId, q)}
          label={`Кількість «${r.name}»`}
        />
        <p className="flex-1 text-right text-xl font-bold">{formatPrice(r.price * r.qty)}</p>
        <span className="flex sm:hidden">{remove}</span>
      </div>

      {qtyHint && <p className="text-sm text-ink-accent">{qtyHint}</p>}
      {change && (
        <div className="flex flex-col gap-1 rounded-lg bg-warning-subtle p-3">
          <p className="text-sm text-ink-warning">
            Доступно лише {change.now} шт, кількість змінено
          </p>
          <p className="text-xs text-ink-muted">
            Було {change.was} шт → тепер {change.now} шт · досягнуто доступного залишку
          </p>
        </div>
      )}
    </li>
  );
}

function SumRow({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-center gap-4">
      <p className="flex-1 text-sm">{label}</p>
      <p className="font-medium whitespace-nowrap">{value}</p>
    </div>
  );
}

/** Figma "Кількість оновлено": dark banner explaining what the stock check changed. */
function StockNotice({ changes }: { changes: StockChange[] }) {
  if (!changes.length) return null;
  const cut = changes.filter((c) => c.now > 0);
  const gone = changes.filter((c) => c.now === 0);
  return (
    <div
      role="status"
      className="flex items-center gap-3 rounded-lg bg-inverse px-4 py-3 text-sm font-medium text-white shadow-popover"
    >
      <AlertCircle className="size-5 shrink-0 text-ink-error" aria-hidden />
      <div className="flex flex-1 flex-col gap-0.5">
        {cut.length > 0 && (
          <p>
            {cut.length === 1
              ? `Кількість товару «${cut[0].name}» змінено відповідно до залишку`
              : "Кількість товарів змінено відповідно до залишку"}
          </p>
        )}
        {gone.map((c) => (
          <p key={c.variantId}>
            {c.name ? `«${c.name}» закінчився` : "Один із товарів закінчився"} — його прибрано з
            кошика
          </p>
        ))}
        <p className="text-white/80">Перевірте кошик перед оформленням</p>
      </div>
      <button type="button" aria-label="Закрити" onClick={dismissStockChanges} className="shrink-0">
        <X className="size-5" aria-hidden />
      </button>
    </div>
  );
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
