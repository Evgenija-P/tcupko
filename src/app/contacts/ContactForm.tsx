"use client";

import Link from "next/link";
import { useActionState, useState } from "react";
import { FormSuccess } from "@/components/ui/FormSuccess";
import { Button } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { Turnstile } from "@/components/ui/Turnstile";
import { sendContactMessage, type LeadState } from "./actions";

export function ContactForm({ turnstileSiteKey }: { turnstileSiteKey: string }) {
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
    const result = await sendContactMessage(prev, form);
    // a Turnstile token works once: ask for a fresh one after every attempt
    setToken("");
    setRound((n) => n + 1);
    return result;
  }, null);

  if (state?.ok) {
    return (
      <FormSuccess
        toast="Повідомлення успішно надіслано"
        text="Ми отримали ваше повідомлення та відповімо за вказаними контактами."
      />
    );
  }

  return (
    <form action={action} className="flex max-w-[520px] flex-col gap-5 rounded-xl bg-surface p-6">
      <p className="text-sm text-ink-muted">Обов’язкові поля позначені зірочкою *</p>
      <TextField
        label="Ім'я*"
        name="name"
        defaultValue={values.name}
        required
        autoComplete="name"
        placeholder="Введіть ім'я"
      />
      <TextField
        label="Телефон або Email*"
        name="contact"
        defaultValue={values.contact}
        required
        autoComplete="email"
        placeholder="+380 XX XXX XX XX або email"
      />
      <TextArea
        label="Повідомлення*"
        name="message"
        defaultValue={values.message}
        required
        maxLength={1500}
        placeholder="Напишіть ваше повідомлення"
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
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          name="consent"
          defaultChecked={values.consent === "on"}
          required
          className="mt-1 size-4 shrink-0 accent-accent"
        />
        <span>
          Погоджуюся на обробку персональних даних (
          <Link href="/privacy" className="underline">
            Політика конфіденційності
          </Link>
          )
        </span>
      </label>
      <Turnstile key={round} siteKey={turnstileSiteKey} onToken={setToken} />
      {state && !state.ok && (
        <p role="alert" className="text-sm text-ink-error">
          {state.error}
        </p>
      )}
      <Button type="submit" loading={pending} disabled={!token} className="w-fit">
        Надіслати
      </Button>
    </form>
  );
}
