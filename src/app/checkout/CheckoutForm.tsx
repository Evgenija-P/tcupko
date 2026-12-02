"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition, type FormEvent } from "react";
import { CartData } from "@/components/cart/CartData";
import { CartRow, type Row } from "@/components/cart/CartRow";
import { OrderSummary } from "@/components/cart/OrderSummary";
import { StockNotice } from "@/components/cart/StockNotice";
import { Button, ButtonLink } from "@/components/ui/Button";
import { TextArea, TextField } from "@/components/ui/Field";
import { Turnstile } from "@/components/ui/Turnstile";
import { RadioCard } from "@/components/ui/RadioCard";
import { contacts as shop } from "@/constants/contacts";
import { clearCart, useStockChanges } from "@/lib/cart";
import {
  type Carrier,
  type Errors,
  type Payment,
  allowedPayments,
  carriers,
  checkDelivery,
  contactsSchema,
  deliveryFields,
  deliveryLabel,
  payments,
} from "@/lib/order";
import { normalizeUaPhone } from "@/lib/phone";
import { priceCart } from "@/lib/pricing";
import { placeOrder } from "./actions";
import { NovaPoshtaFields } from "./NovaPoshtaFields";

const steps = ["Контакти", "Доставка", "Оплата"];

const emptyForm = {
  contacts: { firstName: "", lastName: "", phone: "", email: "" },
  carrier: "np" as Carrier,
  delivery: {} as Record<string, string>,
  payment: "iban" as Payment,
  comment: "",
  accepted: false,
  website: "",
};
type Form = typeof emptyForm;

export function CheckoutForm({ turnstileSiteKey }: { turnstileSiteKey: string }) {
  // the form lives above CartData so that re-reading the stock never resets it
  const [form, setForm] = useState<Form>(emptyForm);
  const [step, setStep] = useState(0);
  const [done, setDone] = useState(false);
  const patch = (p: Partial<Form>) => setForm((f) => ({ ...f, ...p }));

  // the cart is already empty while the "order placed" page is loading
  if (done) return <p className="text-ink-muted">Оформлюємо…</p>;

  return (
    <>
      <ol className="flex gap-6">
        {steps.map((label, i) => (
          <li
            key={label}
            aria-current={i === step ? "step" : undefined}
            className={`flex flex-1 flex-col gap-2 font-medium ${
              i <= step ? "text-ink-accent" : "text-ink-muted"
            }`}
          >
            {i + 1} {label}
            <span className={`h-1 rounded-full ${i <= step ? "bg-accent" : "bg-disabled"}`} />
          </li>
        ))}
      </ol>
      <CartData
        empty={
          <div className="flex flex-col items-start gap-4">
            <p className="text-ink-muted">Кошик порожній — нема що оформлювати.</p>
            <ButtonLink href="/catalog">Перейти до каталогу</ButtonLink>
          </div>
        }
      >
        {(rows, recheck) => (
          <Steps
            rows={rows}
            recheck={recheck}
            form={form}
            patch={patch}
            step={step}
            setStep={setStep}
            onDone={() => setDone(true)}
            turnstileSiteKey={turnstileSiteKey}
          />
        )}
      </CartData>
    </>
  );
}

type StepProps = { form: Form; patch: (p: Partial<Form>) => void };

function Steps({
  rows,
  recheck,
  form,
  patch,
  step,
  setStep,
  onDone,
  turnstileSiteKey,
}: StepProps & {
  rows: Row[];
  recheck: () => void;
  step: number;
  setStep: (step: number) => void;
  onDone: () => void;
  turnstileSiteKey: string;
}) {
  const totals = priceCart(rows);
  const [errors, setErrors] = useState<Errors>({});

  const go = (next: number) => {
    setErrors({});
    setStep(next);
    window.scrollTo({ top: 0 });
  };

  function submitContacts(e: FormEvent) {
    e.preventDefault();
    const parsed = contactsSchema.safeParse(form.contacts);
    if (parsed.success) return go(1);
    setErrors(Object.fromEntries(parsed.error.issues.map((i) => [String(i.path[0]), i.message])));
  }

  function submitDelivery(e: FormEvent) {
    e.preventDefault();
    const { errors } = checkDelivery(form.carrier, form.delivery);
    const d = form.delivery;
    if (form.carrier === "np" && d.manual !== "1") {
      if (!d.cityRef) errors.city = "Оберіть місто зі списку";
      if (!d.officeRef) errors.office = "Оберіть зі списку";
    }
    if (Object.keys(errors).length) return setErrors(errors);
    if (!allowedPayments[form.carrier].includes(form.payment)) patch({ payment: "iban" });
    go(2);
  }

  return (
    <div className="flex flex-col gap-8 lg:flex-row lg:items-start">
      <div className="min-w-0 flex-1">
        {step === 0 && (
          <Contacts form={form} patch={patch} errors={errors} onSubmit={submitContacts} />
        )}
        {step === 1 && (
          <Delivery
            form={form}
            patch={patch}
            errors={errors}
            onSubmit={submitDelivery}
            back={() => go(0)}
          />
        )}
        {step === 2 && (
          <PaymentStep
            form={form}
            patch={patch}
            rows={rows}
            recheck={recheck}
            back={() => go(1)}
            onDone={onDone}
            turnstileSiteKey={turnstileSiteKey}
          />
        )}
      </div>
      <OrderSummary
        lines={rows.map((r) => ({ ...r, key: r.variantId }))}
        totals={totals}
        delivery={
          step === 0
            ? "Спосіб доставки оберете на наступному кроці"
            : deliveryLabel(form.carrier, form.delivery)
        }
      />
    </div>
  );
}

function Contacts({
  form,
  patch,
  errors,
  onSubmit,
}: StepProps & { errors: Errors; onSubmit: (e: FormEvent) => void }) {
  const field = (name: keyof Form["contacts"]) => ({
    name,
    value: form.contacts[name],
    error: errors[name],
    required: true,
    onChange: (e: { target: { value: string } }) =>
      patch({ contacts: { ...form.contacts, [name]: e.target.value } }),
  });

  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <h2 className="text-2xl font-semibold">Контакти</h2>
      <p className="text-sm text-ink-muted">* Обов’язкові поля</p>
      <div className="grid gap-6 sm:grid-cols-2">
        <TextField label="Ім'я*" autoComplete="given-name" {...field("firstName")} />
        <TextField label="Прізвище*" autoComplete="family-name" {...field("lastName")} />
      </div>
      <TextField
        label="Телефон*"
        type="tel"
        inputMode="tel"
        autoComplete="tel"
        placeholder="+380 __ ___ __ __"
        {...field("phone")}
      />
      <TextField
        label="Email*"
        type="email"
        autoComplete="email"
        hint="надішлемо підтвердження та статуси замовлення"
        {...field("email")}
      />
      <p className="text-sm text-ink-muted">
        Використаємо ваші дані лише для оформлення та доставки замовлення.
      </p>
      <Button type="submit">Продовжити до доставки</Button>
      <ButtonLink href="/cart" variant="secondary">
        Повернутися до кошика
      </ButtonLink>
    </form>
  );
}

function Delivery({
  form,
  patch,
  errors,
  onSubmit,
  back,
}: StepProps & { errors: Errors; onSubmit: (e: FormEvent) => void; back: () => void }) {
  return (
    <form noValidate onSubmit={onSubmit} className="flex flex-col gap-6">
      <fieldset className="flex flex-col gap-2">
        <legend className="mb-6 text-2xl font-semibold">Доставка</legend>
        {carriers.map((c) => (
          <div key={c.id} className="flex flex-col gap-2">
            <RadioCard
              name="carrier"
              label={c.label}
              hint={c.hint}
              checked={form.carrier === c.id}
              onChange={() => patch({ carrier: c.id, delivery: {} })}
            />
            {form.carrier === c.id && deliveryFields[c.id].length > 0 && (
              <div className="flex flex-col gap-4 rounded-lg bg-surface p-5">
                {c.id === "np" && (
                  <NovaPoshtaFields
                    values={form.delivery}
                    errors={errors}
                    onChange={(delivery) => patch({ delivery })}
                  />
                )}
                {c.id !== "np" &&
                  deliveryFields[c.id].map((f) => (
                    <TextField
                      key={f.name}
                      label={f.label}
                      name={f.name}
                      value={form.delivery[f.name] ?? ""}
                      error={errors[f.name]}
                      onChange={(e) =>
                        patch({ delivery: { ...form.delivery, [f.name]: e.target.value } })
                      }
                    />
                  ))}
              </div>
            )}
          </div>
        ))}
      </fieldset>
      <p className="text-sm text-ink-muted">Вартість доставки — за тарифами перевізника</p>
      <Button type="submit">Продовжити до оплати</Button>
      <Button variant="secondary" onClick={back}>
        Назад до контактів
      </Button>
    </form>
  );
}

function PaymentStep({
  form,
  patch,
  rows,
  recheck,
  back,
  onDone,
  turnstileSiteKey,
}: StepProps & {
  rows: Row[];
  recheck: () => void;
  back: () => void;
  onDone: () => void;
  turnstileSiteKey: string;
}) {
  const router = useRouter();
  const changes = useStockChanges();
  const [pending, startTransition] = useTransition();
  const [error, setError] = useState("");
  const [stale, setStale] = useState(false);
  const [token, setToken] = useState("");
  const [round, setRound] = useState(0);
  const c = form.contacts;

  function confirm(e: FormEvent) {
    e.preventDefault();
    setError("");
    startTransition(async () => {
      const result = await placeOrder({
        ...form,
        accepted: true,
        turnstileToken: token,
        lines: rows.map((r) => ({ variantId: r.variantId, qty: r.qty })),
      }).catch(() => null);
      if (result?.ok) {
        onDone();
        clearCart();
        router.replace(`/checkout/done/${result.token}`);
        return;
      }
      // a Turnstile token works once: ask for a fresh one before the next attempt
      setToken("");
      setRound((n) => n + 1);
      if (result?.reason === "stock") {
        setStale(true);
        recheck();
        return;
      }
      setError(result?.error ?? "Не вдалося оформити замовлення. Спробуйте ще раз.");
    });
  }

  return (
    <form noValidate onSubmit={confirm} className="flex flex-col gap-6">
      <h2 className="text-2xl font-semibold">Оплата</h2>
      <div className="flex flex-col gap-1 rounded-lg bg-surface p-4">
        <p className="font-medium">
          {c.firstName} {c.lastName} · {normalizeUaPhone(c.phone) ?? c.phone}
        </p>
        <p className="text-sm text-ink-muted">{c.email}</p>
        <p className="text-sm">{deliveryLabel(form.carrier, form.delivery)}</p>
        {form.carrier === "pickup" && <p className="text-xs text-ink-muted">{shop.pickup}</p>}
      </div>

      {(stale || changes.length > 0) && (
        <div className="flex flex-col gap-4">
          <StockNotice changes={changes} />
          <p className="text-sm">
            Поки ви оформлювали, залишок змінився. Перевірте склад замовлення.
          </p>
          <ul className="flex flex-col gap-4">
            {rows.map((r) => (
              <CartRow
                key={r.variantId}
                row={r}
                change={changes.find((x) => x.variantId === r.variantId && x.now > 0)}
                qtyHint={null}
              />
            ))}
          </ul>
          {stale && (
            <Button
              onClick={() => {
                recheck();
                setStale(false);
              }}
            >
              Перевірити наявність
            </Button>
          )}
        </div>
      )}

      <fieldset className="flex flex-col gap-2">
        <legend className="sr-only">Спосіб оплати</legend>
        {payments.map((p) => {
          const available = allowedPayments[form.carrier].includes(p.id);
          return (
            <RadioCard
              key={p.id}
              name="payment"
              label={p.label}
              hint={available ? p.hint : p.unavailable}
              disabled={!available}
              checked={form.payment === p.id}
              onChange={() => patch({ payment: p.id })}
            />
          );
        })}
      </fieldset>

      <TextArea
        label="Коментар до замовлення"
        placeholder="Ваш коментар"
        maxLength={500}
        value={form.comment}
        onChange={(e) => patch({ comment: e.target.value })}
      />
      {/* honeypot: hidden from people, filled by bots */}
      <input
        type="text"
        name="website"
        tabIndex={-1}
        autoComplete="off"
        aria-hidden
        className="sr-only"
        value={form.website}
        onChange={(e) => patch({ website: e.target.value })}
      />
      <label className="flex items-start gap-3">
        <input
          type="checkbox"
          className="mt-1 size-4 shrink-0 accent-accent"
          checked={form.accepted}
          onChange={(e) => patch({ accepted: e.target.checked })}
        />
        <span>
          Я погоджуюсь з умовами{" "}
          <Link href="/offer" target="_blank" className="underline">
            Публічної оферти
          </Link>{" "}
          та{" "}
          <Link href="/privacy" target="_blank" className="underline">
            Політикою конфіденційності
          </Link>
        </span>
      </label>
      {error && (
        <p role="alert" className="text-sm text-ink-error">
          {error}
        </p>
      )}
      <Turnstile key={round} siteKey={turnstileSiteKey} onToken={setToken} />
      <Button type="submit" loading={pending} disabled={!form.accepted || stale || !token}>
        Підтвердити замовлення
      </Button>
      <p className="text-xs text-ink-muted">
        {stale
          ? "Потрібна повторна перевірка наявності. Замовлення ще не оформлено."
          : "Перед підтвердженням повторно перевіримо залишки на складі."}
      </p>
      <Button variant="secondary" onClick={back}>
        Назад до доставки
      </Button>
    </form>
  );
}
