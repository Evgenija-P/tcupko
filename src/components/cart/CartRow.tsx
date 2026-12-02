"use client";

import Image from "next/image";
import Link from "next/link";
import { Trash2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { QtyStepper } from "@/components/ui/QtyStepper";
import type { CartItem } from "@/db/queries/cart";
import { type StockChange, removeFromCart, setCartQty } from "@/lib/cart";
import { formatPrice } from "@/lib/format";

export type Row = CartItem & { qty: number };

export function CartRow({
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
