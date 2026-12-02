"use client";

import { AlertCircle, ChevronDown } from "lucide-react";
import { useId, useRef, useState, type KeyboardEvent } from "react";

export type ComboOption = { ref: string; label: string };

type Props = {
  label: string;
  hint?: string;
  error?: string;
  value: string;
  disabled?: boolean;
  /** `null` = the lookup service is unavailable. */
  search: (query: string) => Promise<ComboOption[] | null>;
  onType: (value: string) => void;
  onSelect: (option: ComboOption) => void;
  onUnavailable: () => void;
};

/** Text field with a server-searched list; becomes a plain field if the search fails. */
export function Combobox({
  label,
  hint,
  error,
  value,
  disabled,
  search,
  onType,
  onSelect,
  onUnavailable,
}: Props) {
  const id = useId();
  const [options, setOptions] = useState<ComboOption[] | null>(null);
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState(0);
  const reqId = useRef(0);

  function load(query: string, delay = 300) {
    setOpen(true);
    const req = ++reqId.current;
    // debounce; a later keystroke makes this request stale
    setTimeout(async () => {
      if (req !== reqId.current) return;
      const res = await search(query).catch(() => null);
      if (req !== reqId.current) return;
      setOptions(res);
      setActive(0);
      if (res === null) onUnavailable();
    }, delay);
  }

  function pick(option: ComboOption) {
    reqId.current++;
    setOpen(false);
    onSelect(option);
  }

  const list = open && options ? options : [];

  function onKeyDown(e: KeyboardEvent) {
    if (e.key === "Escape") return setOpen(false);
    if (!list.length) return;
    if (e.key === "ArrowDown" || e.key === "ArrowUp") {
      e.preventDefault();
      const step = e.key === "ArrowDown" ? 1 : -1;
      setActive((a) => (a + step + list.length) % list.length);
    } else if (e.key === "Enter") {
      e.preventDefault();
      pick(list[active]!);
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <label htmlFor={id} className="text-sm font-medium">
        {label}
      </label>
      <div className="relative">
        <input
          id={id}
          role="combobox"
          aria-expanded={list.length > 0}
          aria-controls={`${id}-list`}
          aria-autocomplete="list"
          aria-activedescendant={list.length ? `${id}-${active}` : undefined}
          aria-invalid={error ? true : undefined}
          autoComplete="off"
          disabled={disabled}
          value={value}
          onChange={(e) => {
            onType(e.target.value);
            load(e.target.value);
          }}
          onFocus={() => load(value, 0)}
          onBlur={() => setOpen(false)}
          onKeyDown={onKeyDown}
          className={`w-full rounded-lg border bg-page py-3 pr-12 pl-4 focus:outline-2 focus:outline-offset-0 focus:outline-accent disabled:cursor-not-allowed disabled:bg-disabled ${
            error ? "border-error" : "border-line"
          }`}
        />
        <ChevronDown
          className="pointer-events-none absolute top-1/2 right-4 size-5 -translate-y-1/2"
          aria-hidden
        />
        {open && options && (
          <ul
            id={`${id}-list`}
            role="listbox"
            className="absolute inset-x-0 top-full z-40 mt-1 max-h-64 overflow-y-auto rounded-lg border border-line-subtle bg-page p-1 shadow-popover"
          >
            {list.map((o, i) => (
              <li
                key={o.ref}
                id={`${id}-${i}`}
                role="option"
                aria-selected={i === active}
                // keep the input focused while choosing
                onMouseDown={(e) => e.preventDefault()}
                onMouseEnter={() => setActive(i)}
                onClick={() => pick(o)}
                className={`cursor-pointer rounded-sm px-3 py-3 text-sm ${
                  i === active ? "bg-accent-subtle" : ""
                }`}
              >
                {o.label}
              </li>
            ))}
            {!list.length && value.trim().length >= 2 && (
              <li className="px-3 py-3 text-sm text-ink-muted">Нічого не знайдено</li>
            )}
          </ul>
        )}
      </div>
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
