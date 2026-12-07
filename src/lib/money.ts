import { CURRENCIES, currencyMeta, isCurrency, type Currency } from "@/lib/config";

export function symbolFor(currency: string): string {
  return currencyMeta(currency).symbol;
}

/** Parse a human amount ("1,234.50") into integer minor units. */
export function toMinor(input: string): number | null {
  const cleaned = input.replace(/[\s,]/g, "");
  if (!/^\d{1,9}(\.\d{0,2})?$/.test(cleaned)) return null;
  const value = Number(cleaned);
  if (!Number.isFinite(value) || value <= 0) return null;
  return Math.round(value * 100);
}

export function formatNumber(minor: number | bigint): string {
  const n = Number(minor) / 100;
  return new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(n);
}

export function formatMoney(minor: number | bigint, currency: string): string {
  return `${currencyMeta(currency).code} ${formatNumber(minor)}`;
}

export type Totals = Record<string, number>;

export function emptyTotals(): Totals {
  const totals: Totals = {};
  for (const currency of CURRENCIES) totals[currency] = 0;
  return totals;
}

/** Add a minor-unit amount to the matching currency bucket. Unknown currencies are ignored. */
export function addToTotals(totals: Totals, currency: string, amountMinor: number | bigint): void {
  if (currency in totals) totals[currency] += Number(amountMinor);
}

export function hasSpending(totals: Totals): boolean {
  return Object.values(totals).some((value) => value > 0);
}

export function currenciesWithSpending(totals: Totals): Currency[] {
  return CURRENCIES.filter((currency) => totals[currency] > 0);
}

/** The user's default currency for new expenses. */
export function preferredCurrencyFor(user: { preferredCurrency: string }): Currency {
  return isCurrency(user.preferredCurrency) ? user.preferredCurrency : "MMK";
}
