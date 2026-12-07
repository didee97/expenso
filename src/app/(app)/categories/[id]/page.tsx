import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { categoryAccess, canWrite } from "@/lib/access";
import { formatDay } from "@/lib/dates";
import { addToTotals, emptyTotals, hasSpending, type Totals } from "@/lib/money";
import { Money } from "@/components/Money";
import { SharePanel } from "@/components/SharePanel";
import { archiveCategory, setCategoryIncluded } from "@/app/actions/categories";
import { CURRENCIES } from "@/lib/config";

export const metadata = { title: "Category" };

type Payer = { name: string; isMe: boolean; total: number };

export default async function CategoryPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ added?: string; updated?: string }>;
}) {
  const user = await requireUser();
  const { id } = await params;
  const notices = await searchParams;

  const access = await categoryAccess(user.id, id);
  if (!access.category) notFound();
  const { category, role } = access;

  const expenses = await prisma.expense.findMany({
    where: { categoryId: category.id, deletedAt: null },
    orderBy: { occurredAt: "desc" },
    include: { payer: { select: { id: true, displayName: true, username: true } } },
  });

  const total: Totals = emptyTotals();
  const payerMaps: Record<string, Map<string, Payer>> = {};
  for (const currency of CURRENCIES) payerMaps[currency] = new Map();
  for (const e of expenses) {
    addToTotals(total, e.currency, e.amountMinor);
    if (!(e.currency in payerMaps)) continue;
    const map = payerMaps[e.currency];
    const entry = map.get(e.payerId) ?? {
      name: e.payer.displayName,
      isMe: e.payerId === user.id,
      total: 0,
    };
    entry.total += Number(e.amountMinor);
    map.set(e.payerId, entry);
  }

  const currencySplits = CURRENCIES.map((currency) => ({
    currency,
    total: total[currency],
    payers: [...payerMaps[currency].values()].sort((a, b) => b.total - a.total),
  })).filter((s) => s.total > 0);

  const payerCount = new Set(expenses.map((e) => e.payerId)).size;

  const grants = role === "owner"
    ? await prisma.categoryGrant.findMany({
        where: { categoryId: category.id, revokedAt: null },
        include: { grantee: { select: { displayName: true, username: true } } },
        orderBy: { createdAt: "asc" },
      })
    : [];

  const writable = canWrite(role);
  const ownerLabel = role === "owner" ? "Yours" : `Shared by ${category.owner.displayName}`;
  const preference = await prisma.categoryPreference.findUnique({
    where: { userId_categoryId: { userId: user.id, categoryId: category.id } },
  });
  const includeShared = preference?.includeShared ?? false;
  const shared = role !== "owner" || grants.length > 0;

  return (
    <main className="page">
      <div className="page-head" style={{ paddingBottom: 10 }}>
        <div>
          <div className="eyebrow">{ownerLabel}</div>
          <h1 className="page-title" style={{ display: "flex", alignItems: "center", gap: 10 }}>
            <span className="dot" style={{ "--c": category.color, width: 9, height: 9, marginTop: 0, borderRadius: 3 } as React.CSSProperties} />
            {category.name}
          </h1>
          <div className="small muted" style={{ marginTop: 6 }}>
            {role === "owner"
              ? grants.length > 0 ? `Shared with ${grants.length} ${grants.length === 1 ? "person" : "people"}` : "Private · only you can see this"
              : role === "contributor" ? "You can add expenses here" : "View only"}
          </div>
        </div>
        <Link href="/categories" className="ghost">All categories</Link>
      </div>

      {notices.added ? <p className="notice ok">Expense recorded.</p> : null}
      {notices.updated ? <p className="notice ok">Expense updated.</p> : null}

      {shared ? (
        <p className={includeShared ? "notice ok" : "notice"}>
          {includeShared
            ? "Other people's spending in this category is included in your monthly totals and budget. Your own expenses here always count."
            : "Only your own expenses in this category are included in your monthly totals. Other people's spending is shown on this page and on Shared."}
        </p>
      ) : null}

      <div className="total-line">
        <span className="eyebrow" style={{ letterSpacing: "0.12em" }}>All time</span>
        <div className="total-amounts">
          {CURRENCIES.map((currency) =>
            total[currency] > 0 ? <Money key={currency} minor={total[currency]} currency={currency} showCode /> : null,
          )}
          {!hasSpending(total) ? <Money minor={0} currency="MMK" /> : null}
        </div>
      </div>

      {shared ? (
        <form action={setCategoryIncluded} style={{ marginTop: 10 }}>
          <input type="hidden" name="categoryId" value={category.id} />
          <input type="hidden" name="include" value={includeShared ? "0" : "1"} />
          <button className="btn btn-quiet">
            {includeShared
              ? "Remove other people's spending from my total"
              : "Add other people's spending to my total"}
          </button>
        </form>
      ) : null}

      {currencySplits.map(({ currency, total: currencyTotal, payers }) =>
        payers.length > 1 ? (
          <div className="split split-currency" key={currency}>
            <div className="split-label">{currency}</div>
            {payers.map((p) => (
              <div className="member" key={p.name + p.total}>
                <span className="avatar sm">{p.name.slice(0, 1).toUpperCase()}</span>
                <span className="nm">{p.isMe ? "You" : p.name}</span>
                <Money minor={p.total} currency={currency} className="amt" />
                <span className="pct">{currencyTotal > 0 ? Math.round((p.total / currencyTotal) * 100) : 0}%</span>
              </div>
            ))}
            <div className="track">
              {payers.map((p) => (
                <i
                  key={p.name + p.total}
                  style={{
                    width: `${currencyTotal > 0 ? (p.total / currencyTotal) * 100 : 0}%`,
                    background: p.isMe ? "var(--accent)" : "var(--ink-3)",
                  }}
                />
              ))}
            </div>
          </div>
        ) : null,
      )}

      {writable ? (
        <div className="flex" style={{ marginTop: 18 }}>
          <Link className="btn btn-primary" href={`/add?category=${category.id}`}>Add expense</Link>
          {role === "owner" ? (
            <form action={archiveCategory}>
              <input type="hidden" name="categoryId" value={category.id} />
              <button className="btn btn-quiet">Archive</button>
            </form>
          ) : null}
        </div>
      ) : null}

      {role === "owner" ? (
        <SharePanel
          categoryId={category.id}
          grants={grants.map((g) => ({
            id: g.id,
            displayName: g.grantee.displayName,
            username: g.grantee.username,
            role: g.role,
          }))}
        />
      ) : null}

      <div className="section-head">
        <h2>Expenses</h2>
        <span className="small muted">{expenses.length}</span>
      </div>

      {expenses.length === 0 ? (
        <div className="empty">
          <div className="display">Nothing here yet</div>
          {writable ? "Add the first expense for this category." : "The owner has not added anything yet."}
        </div>
      ) : (
        <ul className="tx-list">
          {expenses.map((e) => {
            const editable = writable && (role === "owner" || e.payerId === user.id);
            return (
              <li className="tx" key={e.id}>
                <span className="dot" style={{ "--c": category.color } as React.CSSProperties} />
                <div className="body">
                  <div className="t">
                    {e.note?.trim() || category.name}
                    {payerCount > 1 ? (
                      <span className="who">{e.payer.displayName.slice(0, 1).toUpperCase()}</span>
                    ) : null}
                  </div>
                  <div className="m">{formatDay(e.occurredAt, user.timezone)} · {e.payer.displayName}</div>
                </div>
                <Money minor={Number(e.amountMinor)} currency={e.currency} className="v" showCode />
                {editable ? <Link href={`/expenses/${e.id}`} className="link">Edit</Link> : null}
              </li>
            );
          })}
        </ul>
      )}
    </main>
  );
}
