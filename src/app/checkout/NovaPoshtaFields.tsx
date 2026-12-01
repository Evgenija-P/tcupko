"use client";

import { Combobox } from "@/components/ui/Combobox";
import type { Errors } from "@/lib/order";
import { findCities, findOffices } from "./np-actions";

const kinds = [
  { id: "branch", label: "Відділення" },
  { id: "postomat", label: "Поштомат" },
];

type Props = {
  values: Record<string, string>;
  errors: Errors;
  onChange: (values: Record<string, string>) => void;
};

/**
 * City and office from the Nova Poshta lists. `manual` is set when the lookup is down:
 * then typed text is accepted as is, so an order is never blocked.
 */
export function NovaPoshtaFields({ values, errors, onChange }: Props) {
  const kind = values.kind ?? "branch";
  const manual = values.manual === "1";
  const set = (patch: Record<string, string>) => onChange({ ...values, ...patch });
  const officeLabel = kinds.find((k) => k.id === kind)!.label;

  return (
    <>
      <fieldset className="flex gap-6">
        <legend className="sr-only">Куди доставити</legend>
        {kinds.map((k) => (
          <label key={k.id} className="flex cursor-pointer items-center gap-2">
            <input
              type="radio"
              name="np-kind"
              className="size-5 accent-accent"
              checked={kind === k.id}
              onChange={() => set({ kind: k.id, office: "", officeRef: "" })}
            />
            {k.label}
          </label>
        ))}
      </fieldset>
      <Combobox
        label="Місто"
        hint={
          manual ? "Пошук тимчасово недоступний — впишіть вручну" : "Почніть вводити назву міста"
        }
        error={errors.city}
        value={values.city ?? ""}
        search={findCities}
        onType={(city) => set({ city, cityRef: "", office: "", officeRef: "" })}
        onSelect={(o) => set({ city: o.label, cityRef: o.ref, office: "", officeRef: "" })}
        onUnavailable={() => set({ manual: "1" })}
      />
      <Combobox
        // a new city or kind starts with a fresh list
        key={`${values.cityRef}-${kind}`}
        label={officeLabel}
        hint={manual || values.cityRef ? undefined : "Спершу оберіть місто зі списку"}
        error={errors.office}
        value={values.office ?? ""}
        disabled={!manual && !values.cityRef}
        search={(q) =>
          // the chosen label itself would match nothing but its own office
          findOffices(values.cityRef, kind, values.officeRef ? "" : q)
        }
        onType={(office) => set({ office, officeRef: "" })}
        onSelect={(o) => set({ office: o.label, officeRef: o.ref })}
        onUnavailable={() => set({ manual: "1" })}
      />
    </>
  );
}
