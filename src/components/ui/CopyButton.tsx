"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export function CopyButton({ value, label }: { value: string; label: string }) {
  const [copied, setCopied] = useState(false);
  return (
    <button
      type="button"
      aria-label={copied ? "Скопійовано" : `Копіювати: ${label}`}
      onClick={() => navigator.clipboard.writeText(value).then(() => setCopied(true))}
      className="flex size-10 shrink-0 items-center justify-center rounded-lg hover:bg-disabled"
    >
      {copied ? (
        <Check className="size-5 text-success" aria-hidden />
      ) : (
        <Copy className="size-5" aria-hidden />
      )}
    </button>
  );
}
