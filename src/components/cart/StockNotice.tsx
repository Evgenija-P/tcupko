"use client";

import { AlertCircle, X } from "lucide-react";
import { type StockChange, dismissStockChanges } from "@/lib/cart";

/** Figma "Кількість оновлено": dark banner explaining what the stock check changed. */
export function StockNotice({ changes }: { changes: StockChange[] }) {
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
