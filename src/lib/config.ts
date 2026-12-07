export const APP_NAME = "Expenso";

export const APP_TIMEZONE = process.env.APP_TIMEZONE ?? "Asia/Yangon";

export const SESSION_COOKIE = "expenso_session";
export const SESSION_DAYS = 30;

/**
 * Currencies supported by the app. They are independent ledgers: there is no
 * exchange rate and amounts are never converted or added across currencies.
 */
export const CURRENCY_META = [
  { code: "MMK", symbol: "MMK", name: "Myanmar kyat" },
  { code: "THB", symbol: "฿", name: "Thai baht" },
  { code: "USD", symbol: "$", name: "US dollar" },
  { code: "EUR", symbol: "€", name: "Euro" },
  { code: "GBP", symbol: "£", name: "British pound" },
  { code: "CNY", symbol: "¥", name: "Chinese yuan" },
  { code: "SGD", symbol: "S$", name: "Singapore dollar" },
  { code: "MYR", symbol: "RM", name: "Malaysian ringgit" },
  { code: "AUD", symbol: "A$", name: "Australian dollar" },
  { code: "CAD", symbol: "C$", name: "Canadian dollar" },
  { code: "INR", symbol: "₹", name: "Indian rupee" },
  { code: "JPY", symbol: "¥", name: "Japanese yen" },
  { code: "KRW", symbol: "₩", name: "South Korean won" },
] as const;

export type Currency = (typeof CURRENCY_META)[number]["code"];

export const CURRENCIES = CURRENCY_META.map((currency) => currency.code) as Currency[];

export function isCurrency(value: string): value is Currency {
  return CURRENCY_META.some((currency) => currency.code === value);
}

export function currencyMeta(code: string) {
  return CURRENCY_META.find((currency) => currency.code === code) ?? {
    code,
    symbol: code,
    name: code,
  };
}
