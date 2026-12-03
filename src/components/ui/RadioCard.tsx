import type { ComponentProps } from "react";

type Props = Omit<ComponentProps<"input">, "type"> & { label: string; hint: string };

/** Figma "Варіант вибору": bordered card with a radio, title and a hint. */
export function RadioCard({ label, hint, ...props }: Props) {
  return (
    <label className="flex cursor-pointer gap-3 rounded-lg border border-line p-4 has-checked:border-accent has-checked:bg-accent-subtle has-disabled:cursor-not-allowed has-disabled:bg-surface has-disabled:text-ink-disabled">
      <input type="radio" className="mt-0.5 size-5 shrink-0 accent-accent" {...props} />
      <span className="flex flex-col gap-1">
        <span className="font-medium">{label}</span>
        <span className={`text-sm ${props.disabled ? "" : "text-ink-muted"}`}>{hint}</span>
      </span>
    </label>
  );
}
