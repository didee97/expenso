"use client";

import { useActionState } from "react";
import { changePassword, updatePreferences } from "@/app/actions/profile";
import { CURRENCIES, currencyMeta } from "@/lib/config";

function budgetValue(minor: number | null): string {
  return minor ? (minor / 100).toFixed(2) : "";
}

export function PreferencesForm({
  preferredCurrency,
  budgetMinor,
}: {
  preferredCurrency: string;
  budgetMinor: number | null;
}) {
  const [state, action, pending] = useActionState(updatePreferences, undefined);

  return (
    <form action={action}>
      {state?.error ? <p className="notice error">{state.error}</p> : null}
      {state?.ok ? <p className="notice ok">Preferences saved.</p> : null}
      <div className="field">
        <label htmlFor="preferredCurrency">Default entry currency</label>
        <select className="input" id="preferredCurrency" name="preferredCurrency" defaultValue={preferredCurrency}>
          {CURRENCIES.map((currency) => (
            <option key={currency} value={currency}>
              {currency} — {currencyMeta(currency).name}
            </option>
          ))}
        </select>
      </div>
      <div className="field">
        <label htmlFor="mmkBudget">Monthly budget (MMK)</label>
        <input
          className="input"
          id="mmkBudget"
          name="mmkBudget"
          inputMode="decimal"
          placeholder="No budget"
          defaultValue={budgetValue(budgetMinor)}
        />
      </div>
      <p className="small muted" style={{ marginTop: -4, marginBottom: 12 }}>
        One monthly budget, in MMK. Other currencies are tracked independently without their own budget.
      </p>
      <button className="btn" disabled={pending}>{pending ? "Saving…" : "Save preferences"}</button>
    </form>
  );
}

export function ChangePasswordForm() {
  const [state, action, pending] = useActionState(changePassword, undefined);

  return (
    <form action={action}>
      {state?.error ? <p className="notice error">{state.error}</p> : null}
      {state?.ok ? <p className="notice ok">Password changed.</p> : null}
      <div className="field">
        <label htmlFor="currentPassword">Current password</label>
        <input className="input" id="currentPassword" name="currentPassword" type="password" autoComplete="current-password" required />
      </div>
      <div className="field">
        <label htmlFor="newPassword">New password</label>
        <input className="input" id="newPassword" name="newPassword" type="password" autoComplete="new-password" minLength={10} required />
      </div>
      <button className="btn" disabled={pending}>{pending ? "Changing…" : "Change password"}</button>
    </form>
  );
}
