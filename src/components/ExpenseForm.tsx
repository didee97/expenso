"use client";

import { useActionState, useEffect, useState } from "react";
import Link from "next/link";
import { createExpense, updateExpense } from "@/app/actions/expenses";
import { CURRENCIES, currencyMeta, type Currency } from "@/lib/config";
import { symbolFor } from "@/lib/money";

type Category = { id: string; name: string; color: string; ownerName?: string; shared?: boolean };

type Props = {
  categories: Category[];
  defaultCurrency: Currency;
  nowLocal: string;
  defaultCategoryId?: string;
  mode?: "create" | "edit";
  expense?: {
    id: string;
    amountMinor: number;
    currency: Currency;
    categoryId: string;
    occurredAtLocal: string;
    note: string | null;
  };
};

function pretty(value: string): string {
  const [whole, decimals] = value.split(".");
  const grouped = whole.replace(/\B(?=(\d{3})+(?!\d))/g, ",");
  return decimals !== undefined ? `${grouped}.${decimals}` : grouped;
}

export function ExpenseForm({
  categories,
  defaultCurrency,
  nowLocal,
  defaultCategoryId,
  mode = "create",
  expense,
}: Props) {
  const [amount, setAmount] = useState(
    expense ? (expense.amountMinor / 100).toFixed(2) : "0",
  );
  const [currency, setCurrency] = useState<Currency>(expense?.currency ?? defaultCurrency);
  const [categoryId, setCategoryId] = useState(
    expense?.categoryId ?? defaultCategoryId ?? categories[0]?.id ?? "",
  );

  const currencySymbol = symbolFor(currency);
  const isCode = /^[A-Za-z]/.test(currencySymbol);

  const action = mode === "edit" ? updateExpense : createExpense;
  const [state, formAction, pending] = useActionState(action, undefined);

  function press(key: string) {
    setAmount((prev) => {
      if (key === "del") return prev.length > 1 ? prev.slice(0, -1) : "0";
      if (key === ".") return prev.includes(".") ? prev : `${prev}.`;
      const decimals = prev.split(".")[1];
      if (decimals !== undefined && decimals.length >= 2) return prev;
      if (prev === "0") return key;
      if (prev.replace(".", "").length >= 9) return prev;
      return prev + key;
    });
  }

  useEffect(() => {
    function onKey(event: KeyboardEvent) {
      const el = document.activeElement;
      if (el && ["INPUT", "TEXTAREA", "SELECT"].includes(el.tagName)) return;
      if (/^[0-9]$/.test(event.key)) {
        event.preventDefault();
        press(event.key);
      } else if (event.key === "." || event.key === ",") {
        event.preventDefault();
        press(".");
      } else if (event.key === "Backspace") {
        event.preventDefault();
        press("del");
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, []);

  const disabled = pending || amount === "0" || amount === "0." || categories.length === 0;

  return (
    <form action={formAction}>
      {state?.error ? <p className="notice error">{state.error}</p> : null}
      {expense ? <input type="hidden" name="expenseId" value={expense.id} /> : null}
      <input type="hidden" name="amount" value={amount} />
      <input type="hidden" name="currency" value={currency} />
      <input type="hidden" name="categoryId" value={categoryId} />

      <div className="entry">
        <div className="cur-select-wrap">
          <select
            className="input cur-select"
            value={currency}
            onChange={(event) => setCurrency(event.target.value as Currency)}
            aria-label="Currency"
          >
            {CURRENCIES.map((code) => (
              <option key={code} value={code}>
                {code} — {currencyMeta(code).name}
              </option>
            ))}
          </select>
        </div>
        <div className="money entry-amount" aria-live="polite">
          <span className={`cur ${isCode ? "curcode" : ""}`}>{currencySymbol}</span>
          {isCode ? " " : ""}
          {pretty(amount)}
        </div>
        <div className="rate">Amount in {currency}</div>
      </div>

      <div className="chips" role="listbox" aria-label="Category">
        {categories.map((c) => (
          <button
            key={c.id}
            type="button"
            role="option"
            aria-selected={categoryId === c.id}
            className={`chip ${categoryId === c.id ? "on" : ""}`}
            onClick={() => setCategoryId(c.id)}
          >
            <span className="dot" style={{ "--c": c.color } as React.CSSProperties} />
            {c.shared && c.ownerName ? `${c.name} · ${c.ownerName}` : c.name}
          </button>
        ))}
      </div>

      {categories.length === 0 ? (
        <p className="notice error">
          Create a category first. <Link href="/categories">Go to categories</Link>
        </p>
      ) : null}

      <div className="field" style={{ marginTop: 14 }}>
        <label htmlFor="occurredAt">When</label>
        <input
          className="input"
          id="occurredAt"
          name="occurredAt"
          type="datetime-local"
          defaultValue={expense?.occurredAtLocal ?? nowLocal}
        />
      </div>

      <input
        className="note-input"
        name="note"
        placeholder="Add a note (optional)"
        maxLength={280}
        defaultValue={expense?.note ?? ""}
        enterKeyHint="done"
        aria-label="Note"
      />

      <div className="keypad">
        {["1", "2", "3", "4", "5", "6", "7", "8", "9", ".", "0"].map((k) => (
          <button key={k} type="button" className="key" onClick={() => press(k)}>
            {k}
          </button>
        ))}
        <button type="button" className="key" onClick={() => press("del")} aria-label="Delete">
          <svg width="22" height="16" viewBox="0 0 24 18" fill="none" stroke="currentColor" strokeWidth="1.4" strokeLinecap="round" strokeLinejoin="round">
            <path d="M9 2h11a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9L2 9z" />
            <path d="m12 6.5 4 5M16 6.5l-4 5" />
          </svg>
        </button>
      </div>

      <button className="btn btn-primary btn-block" disabled={disabled}>
        {pending ? "Saving…" : mode === "edit" ? "Save changes" : `Record ${isCode ? `${currencySymbol} ` : currencySymbol}${pretty(amount)}`}
      </button>
      <p className="privacy">
        <svg width="11" height="12" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
          <rect x="1" y="5" width="9" height="6.5" rx="1.5" />
          <path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" />
        </svg>
        Private until you share the category
      </p>
    </form>
  );
}
