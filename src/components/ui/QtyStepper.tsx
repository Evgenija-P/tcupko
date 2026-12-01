"use client";

import { Minus, Plus } from "lucide-react";

type Props = { value: number; max: number; onChange: (qty: number) => void; label?: string };

/** Figma "Кількість з обмеженням залишку": − value +, 1…max. */
export function QtyStepper({ value, max, onChange, label = "Кількість" }: Props) {
  const top = Math.max(1, max);
  const set = (n: number) => onChange(Math.min(Math.max(1, n), top));
  return (
    <div className="flex h-12 shrink-0 items-center rounded-lg border border-line bg-page">
      <button
        type="button"
        aria-label="Менше"
        disabled={value <= 1}
        onClick={() => set(value - 1)}
        className="flex size-12 items-center justify-center disabled:text-ink-disabled"
      >
        <Minus className="size-5" aria-hidden />
      </button>
      <input
        type="number"
        aria-label={label}
        min={1}
        max={top}
        value={value}
        onChange={(e) => set(Number(e.target.value) || 1)}
        className="w-14 [appearance:textfield] bg-transparent text-center font-medium [&::-webkit-inner-spin-button]:appearance-none"
      />
      <button
        type="button"
        aria-label="Більше"
        disabled={value >= max}
        onClick={() => set(value + 1)}
        className="flex size-12 items-center justify-center disabled:text-ink-disabled"
      >
        <Plus className="size-5" aria-hidden />
      </button>
    </div>
  );
}
