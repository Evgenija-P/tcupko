import { AlertCircle } from "lucide-react";
import type { ComponentProps, ReactNode } from "react";

type Extra = { label: string; error?: string; hint?: ReactNode };

// The 1px border stays in every state so focus and errors never change the size.
const control = (error?: string) =>
  `w-full rounded-lg border bg-page px-4 py-3 text-base focus:outline-2 focus:outline-offset-0 focus:outline-accent ${
    error ? "border-error" : "border-line"
  }`;

function Wrapper({ label, error, hint, children }: Extra & { children: ReactNode }) {
  return (
    <div className="flex min-w-0 flex-col gap-2">
      <label className="flex flex-col gap-2 text-sm font-medium">
        {label}
        {children}
      </label>
      {error && (
        <p role="alert" className="flex items-center gap-1 text-xs text-ink-error">
          <AlertCircle className="size-4 shrink-0" aria-hidden />
          {error}
        </p>
      )}
      {hint && <p className="text-xs text-ink-muted">{hint}</p>}
    </div>
  );
}

export function TextField({ label, error, hint, ...props }: Extra & ComponentProps<"input">) {
  return (
    <Wrapper label={label} error={error} hint={hint}>
      <input
        aria-invalid={error ? true : undefined}
        className={`${control(error)} font-normal`}
        {...props}
      />
    </Wrapper>
  );
}

export function TextArea({ label, error, hint, ...props }: Extra & ComponentProps<"textarea">) {
  return (
    <Wrapper label={label} error={error} hint={hint}>
      <textarea rows={3} className={`${control(error)} font-normal`} {...props} />
    </Wrapper>
  );
}
