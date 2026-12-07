import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { periodRange } from "@/lib/dates";
import { addToTotals, emptyTotals, type Totals } from "@/lib/money";
import { Money } from "@/components/Money";
import { CURRENCIES } from "@/lib/config";

export const metadata = { title: "Shared" };

export default async function SharedPage() {
  const user = await requireUser();
  const { start, end } = periodRange("month", user.timezone);

  const received = await prisma.categoryGrant.findMany({
    where: { granteeId: user.id, revokedAt: null, category: { archivedAt: null } },
    include: {
      category: {
        include: {
          owner: { select: { displayName: true, username: true } },
          preferences: { where: { userId: user.id }, select: { includeShared: true } },
        },
      },
    },
    orderBy: { createdAt: "desc" },
  });

  const given = await prisma.category.findMany({
    where: {
      ownerId: user.id,
      archivedAt: null,
      grants: { some: { revokedAt: null } },
    },
    include: {
      grants: {
        where: { revokedAt: null },
        include: { grantee: { select: { displayName: true, username: true } } },
      },
      preferences: { where: { userId: user.id }, select: { includeShared: true } },
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
  });

  const ids = [...new Set([...received.map((g) => g.categoryId), ...given.map((c) => c.id)])];
  const rows = ids.length
    ? await prisma.expense.findMany({
        where: { categoryId: { in: ids }, deletedAt: null, occurredAt: { gte: start, lt: end } },
        select: { categoryId: true, amountMinor: true, currency: true },
      })
    : [];

  const totals = new Map<string, Totals>();
  for (const row of rows) {
    const entry = totals.get(row.categoryId) ?? emptyTotals();
    addToTotals(entry, row.currency, row.amountMinor);
    totals.set(row.categoryId, entry);
  }
  const totalsOf = (id: string) => totals.get(id) ?? emptyTotals();

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">This month</div>
          <h1 className="page-title">Shared</h1>
        </div>
      </div>

      {received.length === 0 && given.length === 0 ? (
        <div className="empty">
          <div className="display">Nothing is shared</div>
          That is the default. Open one of your categories and use the Sharing panel to grant someone access. Only that category becomes visible.
          <div style={{ marginTop: 18 }}>
            <Link href="/categories" className="btn">Go to categories</Link>
          </div>
        </div>
      ) : null}

      {received.length > 0 ? (
        <>
          <div className="section-head" style={{ marginTop: 8 }}>
            <h2>Shared with you</h2>
            <span className="small muted">{received.length}</span>
          </div>
          <ul className="row-list">
            {received.map((g) => {
              const t = totalsOf(g.categoryId);
              return (
                <li key={g.id}>
                  <Link href={`/categories/${g.categoryId}`} className="row">
                    <span className="dot" style={{ "--c": g.category.color, marginTop: 4 } as React.CSSProperties} />
                    <div className="grow">
                      <div className="r1">
                        <span className="nm">
                          {g.category.name}
                          <span className="tag">{g.role === "contributor" ? "Can add" : "View only"}</span>
                          <span className="tag">
                            {g.category.preferences[0]?.includeShared ? "Added" : "Not added"}
                          </span>
                        </span>
                        <div className="amt-stack">
                          {CURRENCIES.map((currency) =>
                            t[currency] > 0 ? <Money key={currency} minor={t[currency]} currency={currency} className="amt" showCode /> : null,
                          )}
                        </div>
                      </div>
                      <div className="sub">from {g.category.owner.displayName} · @{g.category.owner.username}</div>
                    </div>
                    <span className="chev">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      {given.length > 0 ? (
        <>
          <div className="section-head">
            <h2>You share</h2>
            <span className="small muted">{given.length}</span>
          </div>
          <ul className="row-list">
            {given.map((c) => {
              const t = totalsOf(c.id);
              return (
                <li key={c.id}>
                  <Link href={`/categories/${c.id}`} className="row">
                    <span className="dot" style={{ "--c": c.color, marginTop: 4 } as React.CSSProperties} />
                    <div className="grow">
                      <div className="r1">
                        <span className="nm">
                          {c.name}
                          <span className="tag">
                            {c.preferences[0]?.includeShared ? "Added" : "Not added"}
                          </span>
                        </span>
                        <div className="amt-stack">
                          {CURRENCIES.map((currency) =>
                            t[currency] > 0 ? <Money key={currency} minor={t[currency]} currency={currency} className="amt" showCode /> : null,
                          )}
                        </div>
                      </div>
                      <div className="sub">
                        with{" "}
                        {c.grants
                          .map((g) => `${g.grantee.displayName} (${g.role === "contributor" ? "can add" : "view"})`)
                          .join(", ")}
                      </div>
                    </div>
                    <span className="chev">›</span>
                  </Link>
                </li>
              );
            })}
          </ul>
        </>
      ) : null}

      <div className="panel" style={{ marginTop: 26 }}>
        <div className="h">
          <svg width="13" height="14" viewBox="0 0 11 12" fill="none" stroke="currentColor" strokeWidth="1.2" aria-hidden="true">
            <rect x="1" y="5" width="9" height="6.5" rx="1.5" />
            <path d="M3 5V3.5a2.5 2.5 0 0 1 5 0V5" />
          </svg>
          Permission is per category
        </div>
        <p>
          Access is checked on the server for every read and write. Revoking a share takes effect immediately, and a viewer can never load the expenses of a category that was not granted.
        </p>
      </div>
    </main>
  );
}
