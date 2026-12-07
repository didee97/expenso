import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { dashboardData } from "@/lib/dashboard";
import { formatMoney, hasSpending, preferredCurrencyFor } from "@/lib/money";
import { formatDay, greeting, normalizePeriod } from "@/lib/dates";
import { Money } from "@/components/Money";
import { TrendChart } from "@/components/TrendChart";
import { CURRENCIES } from "@/lib/config";

export const metadata = { title: "Home" };

export default async function HomePage({
  searchParams,
}: {
  searchParams: Promise<{ p?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;
  const period = normalizePeriod(params.p);
  const data = await dashboardData({ id: user.id, timezone: user.timezone }, period);

  const activeCurrencies = CURRENCIES.filter(
    (currency) => data.total[currency] > 0 || data.budgets[currency] != null,
  );
  const displayCurrencies = activeCurrencies.length > 0 ? activeCurrencies : [preferredCurrencyFor(user)];
  const trendCurrencies = CURRENCIES.filter((currency) => data.days.some((day) => day.totals[currency] > 0));
  const sharedCurrencies = CURRENCIES.filter((currency) => data.shared[currency] > 0);
  const availableShared = data.categories.filter((category) => category.shared && !category.includeShared);

  const maxByCurrency: Record<string, number> = {};
  for (const currency of CURRENCIES) {
    maxByCurrency[currency] = Math.max(
      ...data.categoryTotals.map((category) => category.totals[currency]),
      1,
    );
  }

  const previousLabel = period === "today" ? "yesterday" : period === "week" ? "last week" : "last month";
  const previousNoun = period === "today" ? "day" : period === "week" ? "week" : "month";
  const periodName = period === "today" ? "Today" : period === "week" ? "This week" : "This month";
  const noPriorSpending = displayCurrencies.every((currency) => data.delta[currency] === null);
  const firstName = user.displayName.split(" ")[0];

  const mmkBudget = data.budgets.MMK;
  const mmkBudgetPct = mmkBudget
    ? Math.min(100, Math.round((data.total.MMK / mmkBudget) * 100))
    : null;

  return (
    <main className="page">
      <div style={{ padding: "8px 0 0" }}>
        <div className="eyebrow">Expenso</div>
        <div className="display" style={{ fontSize: 19, marginTop: 7 }}>
          {greeting(user.timezone)}, {firstName}
        </div>
      </div>

      <div className="hero">
        <div className="eyebrow">{periodName}</div>
        <div className="currency-grid">
          {displayCurrencies.map((currency) => {
            const delta = data.delta[currency];
            return (
              <div className="currency-card" key={currency}>
                <div className="currency-code">{currency}</div>
                <Money minor={data.total[currency]} currency={currency} />
                {delta === null ? null : (
                  <div className="delta">
                    <span className={delta >= 0 ? "up" : "down"}>
                      {delta >= 0 ? "▲" : "▼"} {Math.abs(delta).toFixed(1)}%
                    </span>{" "}
                    from {previousLabel}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {noPriorSpending ? (
          <div className="delta">No spending in the previous {previousNoun} yet.</div>
        ) : null}

        {period === "month" && mmkBudget && mmkBudgetPct !== null ? (
          <div className="budget">
            <div className="row">
              <span>Budget {formatMoney(mmkBudget, "MMK")}</span>
              <span>{Math.max(0, 100 - mmkBudgetPct)}% left</span>
            </div>
            <div className="track">
              <i
                style={{
                  width: `${mmkBudgetPct}%`,
                  "--c": mmkBudgetPct >= 100 ? "var(--accent)" : "var(--ink-2)",
                } as React.CSSProperties}
              />
            </div>
          </div>
        ) : null}
      </div>

      <div className="seg" role="tablist" aria-label="Period">
        <Link href="/?p=today" className={period === "today" ? "on" : ""} scroll={false}>Today</Link>
        <Link href="/?p=week" className={period === "week" ? "on" : ""} scroll={false}>Week</Link>
        <Link href="/?p=month" className={period === "month" ? "on" : ""} scroll={false}>Month</Link>
      </div>

      {trendCurrencies.length > 0 ? (
        <div className="chart-grid">
          {trendCurrencies.map((currency) => (
            <div className="chart-block" key={currency}>
              <div className="eyebrow">{currency}</div>
              <TrendChart
                days={data.days.map((day) => ({
                  key: day.key,
                  label: day.label,
                  total: day.totals[currency],
                }))}
                currency={currency}
              />
            </div>
          ))}
        </div>
      ) : null}

      {sharedCurrencies.length > 0 ? (
        <div className="panel" style={{ marginTop: 16 }}>
          <div className="flex-between">
            <div>
              <div className="eyebrow">Shared with you</div>
              <div className="small muted" style={{ marginTop: 4 }}>Other people's spending added to your total</div>
            </div>
            <div className="shared-currencies">
              {sharedCurrencies.map((currency) => (
                <div key={currency}>
                  <div className="eyebrow">{currency}</div>
                  <Money minor={data.shared[currency]} currency={currency} />
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : null}

      {availableShared.length > 0 && (hasSpending(data.total) || data.recent.length > 0) ? (
        <p className="small muted" style={{ marginTop: 10 }}>
          Some shared spending is not added to your totals.{" "}
          <Link href="/shared" className="link">Review shared categories</Link>.
        </p>
      ) : null}

      {data.categoryTotals.length > 0 ? (
        <>
          <div className="section-head">
            <h2>Where it went</h2>
            <Link href="/categories" className="link">All categories</Link>
          </div>
          <ul className="cat-list">
            {data.categoryTotals.slice(0, 5).map((c) => (
              <li key={c.id}>
                <Link href={`/categories/${c.id}`} className="cat">
                  <span className="dot" style={{ "--c": c.color } as React.CSSProperties} />
                  <div className="cat-main">
                    <div className="cat-row">
                      <span className="cat-name">
                        {c.name}
                        {c.role !== "owner" ? <small>shared</small> : null}
                      </span>
                      <div className="amt-stack">
                        {CURRENCIES.map((currency) =>
                          c.totals[currency] > 0 ? (
                            <Money key={currency} minor={c.totals[currency]} currency={currency} className="cat-amt" showCode />
                          ) : null,
                        )}
                      </div>
                    </div>
                    <div className="track-pair">
                      {CURRENCIES.filter((currency) => c.totals[currency] > 0).map((currency, index) => (
                        <div className="track" key={currency}>
                          <i
                            style={{
                              width: `${Math.max(4, (c.totals[currency] / maxByCurrency[currency]) * 100)}%`,
                              "--c": c.color,
                              opacity: index === 0 ? 1 : 0.55,
                            } as React.CSSProperties}
                          />
                        </div>
                      ))}
                    </div>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {data.recent.length > 0 ? (
        <>
          <div className="section-head"><h2>Recent</h2></div>
          <ul className="tx-list">
            {data.recent.map((e) => (
              <li key={e.id}>
                <Link href={`/expenses/${e.id}`} className="tx">
                  <span className="dot" style={{ "--c": e.category.color } as React.CSSProperties} />
                  <div className="body">
                    <div className="t">
                      {e.note?.trim() || e.category.name}
                      {e.payerId !== user.id ? (
                        <span className="who">{e.payer.displayName.slice(0, 1).toUpperCase()}</span>
                      ) : null}
                    </div>
                    <div className="m">{e.category.name} · {formatDay(e.occurredAt, user.timezone)}</div>
                  </div>
                  <Money minor={Number(e.amountMinor)} currency={e.currency} className="v" showCode />
                </Link>
              </li>
            ))}
          </ul>
        </>
      ) : null}

      {!hasSpending(data.total) && data.recent.length === 0 ? (
        <div className="empty">
          <div className="display">A blank page</div>
          Record the first expense and the totals will take care of themselves.
          <div style={{ marginTop: 18 }}>
            <Link href="/add" className="btn btn-primary">Record an expense</Link>
          </div>
          {availableShared.length > 0 ? (
            <p className="small muted" style={{ marginTop: 14 }}>
              Shared spending is available but not added to your totals.{" "}
              <Link href="/shared" className="link">Review shared categories</Link>.
            </p>
          ) : null}
        </div>
      ) : null}
    </main>
  );
}
