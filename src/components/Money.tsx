import { symbolFor } from "@/lib/money";
import { currencyMeta } from "@/lib/config";

export function Money({
  minor,
  currency,
  className,
  showCode = false,
}: {
  minor: number;
  currency: string;
  className?: string;
  showCode?: boolean;
}) {
  const formatted = new Intl.NumberFormat("en-US", {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(minor / 100);
  const [whole, decimals] = formatted.split(".");
  const symbol = showCode ? currencyMeta(currency).code : symbolFor(currency);
  const isCode = showCode || /^[A-Za-z]/.test(symbol);

  return (
    <span className={`money ${className ?? ""}`}>
      <span className={`cur ${isCode ? "curcode" : ""}`}>{symbol}</span>
      {isCode ? " " : ""}
      {whole}
      <span className="dec">.{decimals}</span>
    </span>
  );
}
