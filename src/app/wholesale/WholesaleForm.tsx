"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormSuccess } from "@/components/ui/FormSuccess";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { Turnstile } from "@/components/ui/Turnstile";
import type { LeadState } from "@/app/contacts/actions";
import { sendWholesaleRequest } from "./actions";

export function WholesaleForm({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const [values, setValues] = useState<Record<string, string>>({});
  const [state, action, pending] = useActionState<LeadState, FormData>(async (prev, form) => {
    // React resets the form after an action: remember what was typed and put it back
    setValues(
      Object.fromEntries([...form].filter(([, v]) => typeof v === "string")) as Record<
        string,
        string
      >,
    );
    const result = await sendWholesaleRequest(prev, form);
    // a Turnstile token works once: ask for a fresh one after every attempt
    setToken("");
    setRound((n) => n + 1);
    return result;
  }, null);

  if (state?.ok) {
    return (
      <FormSuccess
        toast="Запит успішно надіслано"
        text="Ми отримали ваш запит. Менеджер зв’яжеться з вами за вказаними контактами."
      />
    );
  }

  return (
    <form action={action} className="flex max-w-[520px] flex-col gap-5 rounded-xl bg-surface p-6">
      <p className="text-sm text-ink-muted">Обов’язкові поля позначені зірочкою *</p>
      <TextField
        label="Компанія або ФОП"
        name="company"
        defaultValue={values.company}
        autoComplete="organization"
        placeholder="Назва компанії або ФОП"
      />
      <TextField
        label="Контактна особа*"
        name="name"
        defaultValue={values.name}
        required
        autoComplete="name"
        placeholder="Ім'я та прізвище"
      />
      <TextField
        label="Телефон*"
        name="phone"
        defaultValue={values.phone}
        type="tel"
        inputMode="tel"
        required
        autoComplete="tel"
        placeholder="+380 XX XXX XX XX"
      />
      <TextField
        label="Email"
        name="email"
        defaultValue={values.email}
        type="email"
        autoComplete="email"
        placeholder="email@example.com"
      />
      <TextArea
        label="Перелік товарів та обсяги*"
        name="items"
        defaultValue={values.items}
        required
        maxLength={2000}
        placeholder="Вкажіть назви товарів і кількість"
      />
      <TextArea
        label="Коментар"
        name="comment"
        defaultValue={values.comment}
        maxLength={1000}
        placeholder="Додаткова інформація до запиту"
      />
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        className="hidden"
        aria-hidden
      />
      <input type="hidden" name="turnstile" value={token} />
      <p className="text-sm text-ink-muted">
        Надсилаючи запит, ви погоджуєтеся з{" "}
        <Link href="/privacy" className="underline">
          Політикою конфіденційності
        </Link>
        .
      </p>
      <Turnstile key={round} siteKey={turnstileSiteKey} onToken={setToken} />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-ink-error">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={pending} disabled={!token} className="w-fit">
        Надіслати запит
      </Button>
    </form>
  );
}
