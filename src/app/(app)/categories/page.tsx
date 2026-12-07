import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { visibleCategories } from "@/lib/dashboard";
import { periodRange } from "@/lib/dates";
import { addToTotals, emptyTotals, hasSpending, type Totals } from "@/lib/money";
import { CURRENCIES } from "@/lib/config";
import { Money } from "@/components/Money";
import { CategoryForm } from "@/components/CategoryForm";

export const metadata = { title: "Categories" };

export default async function CategoriesPage() {
  const user = await requireUser();
  const categories = await visibleCategories(user.id);
  const { start, end } = periodRange("month", user.timezone);

  const rows = await prisma.expense.findMany({
    where: {
      categoryId: { in: categories.map((c) => c.id) },
      deletedAt: null,
      occurredAt: { gte: start, lt: end },
    },
    select: { categoryId: true, amountMinor: true, currency: true },
  });

  const totals = new Map<string, { totals: Totals; count: number }>();
  for (const row of rows) {
    const entry = totals.get(row.categoryId) ?? { totals: emptyTotals(), count: 0 };
    addToTotals(entry.totals, row.currency, row.amountMinor);
    entry.count += 1;
    totals.set(row.categoryId, entry);
  }

  const sorted = categories
    .map((c) => ({
      ...c,
      totals: totals.get(c.id)?.totals ?? emptyTotals(),
      count: totals.get(c.id)?.count ?? 0,
    }))
    .sort((a, b) => {
      for (const currency of CURRENCIES) {
        const difference = b.totals[currency] - a.totals[currency];
        if (difference !== 0) return difference;
      }
      return 0;
    });

  return (
    <main className="page">
      <div className="page-head">
        <div>
          <div className="eyebrow">This month</div>
          <h1 className="page-title">Categories</h1>
        </div>
        <span className="ghost">{categories.length} visible</span>
      </div>

      <details className="add-cat" style={{ marginTop: 0, marginBottom: 18 }}>
        <summary>＋ New category</summary>
        <CategoryForm />
      </details>

      {sorted.length === 0 ? (
        <div className="empty">
          <div className="display">No categories yet</div>
          Add one above, then record an expense.
        </div>
      ) : (
        <ul className="row-list">
          {sorted.map((c) => (
            <li key={c.id}>
              <Link href={`/categories/${c.id}`} className="row">
                <span className="dot" style={{ "--c": c.color, marginTop: 4 } as React.CSSProperties} />
                <div className="grow">
                  <div className="r1">
                    <span className="nm">
                      {c.name}
                      {c.shared ? <span className="tag">Shared</span> : null}
                      {c.shared ? <span className="tag">{c.includeShared ? "Added" : "Not added"}</span> : null}
                    </span>
                    <div className="amt-stack">
                      {CURRENCIES.map((currency) =>
                        c.totals[currency] > 0 ? (
                          <Money key={currency} minor={c.totals[currency]} currency={currency} className="amt" showCode />
                        ) : null,
                      )}
                      {!hasSpending(c.totals) ? <span className="amt">—</span> : null}
                    </div>
                  </div>
                  <div className="sub">
                    {c.count} {c.count === 1 ? "expense" : "expenses"} this month ·{" "}
                    {c.role === "owner"
                      ? c.shared ? "shared" : "private"
                      : c.role === "contributor"
                        ? `shared by ${c.ownerName} · you can add`
                        : `shared by ${c.ownerName} · view only`}
                    {c.shared ? (c.includeShared ? " · added to your totals" : " · not added to your totals") : ""}
                  </div>
                </div>
                <span className="chev">›</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </main>
  );
}
