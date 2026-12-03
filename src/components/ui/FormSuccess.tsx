"use client";

import { useState } from "react";
import { CheckCircle2, X } from "lucide-react";
import { ButtonLink } from "./Button";

/** Figma "Повідомлення надіслано / Запит надіслано": green panel with a dismissible toast. */
export function FormSuccess({ toast, text }: { toast: string; text: string }) {
  const [toastOpen, setToastOpen] = useState(true);
  return (
    <div className="flex max-w-[520px] flex-col gap-4 rounded-xl bg-success/10 p-6">
      {toastOpen && (
        <div
          role="status"
          className="flex items-center gap-3 rounded-lg bg-inverse px-4 py-3 text-sm text-white shadow-popover"
        >
          <CheckCircle2 className="size-5 shrink-0 text-success" aria-hidden />
          <span className="flex-1">{toast}</span>
          <button type="button" aria-label="Закрити" onClick={() => setToastOpen(false)}>
            <X className="size-5" aria-hidden />
          </button>
        </div>
      )}
      <h2 className="text-xl font-semibold">Дякуємо за звернення!</h2>
      <p>{text}</p>
      <ButtonLink href="/" variant="secondary" className="w-fit">
        На головну
      </ButtonLink>
    </div>
  );
}
