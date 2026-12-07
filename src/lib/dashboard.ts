import { prisma } from "@/lib/db";
import { addToTotals, emptyTotals, hasSpending, type Totals } from "@/lib/money";
import { CURRENCIES } from "@/lib/config";
import { dayKey, periodRange, previousRange, type Period } from "@/lib/dates";

export type VisibleCategory = {
  id: string;
  name: string;
  color: string;
  ownerId: string;
  ownerName: string;
  role: "owner" | "viewer" | "contributor";
  shared: boolean;
  includeShared: boolean;
};

export type CategoryTotal = VisibleCategory & { totals: Totals };

export async function visibleCategories(userId: string): Promise<VisibleCategory[]> {
  const rows = await prisma.category.findMany({
    where: {
      archivedAt: null,
      OR: [
        { ownerId: userId },
        { grants: { some: { granteeId: userId, revokedAt: null } } },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    include: {
      owner: { select: { displayName: true } },
      grants: { where: { revokedAt: null }, select: { granteeId: true, role: true } },
      preferences: { where: { userId }, select: { includeShared: true } },
    },
  });

  return rows.map((c) => {
    const myGrant = c.grants.find((grant) => grant.granteeId === userId);
    return {
      id: c.id,
      name: c.name,
      color: c.color,
      ownerId: c.ownerId,
      ownerName: c.owner.displayName,
      role: c.ownerId === userId ? "owner" : ((myGrant?.role as VisibleCategory["role"]) ?? "viewer"),
      shared: c.grants.length > 0,
      includeShared: c.preferences[0]?.includeShared ?? false,
    };
  });
}

export async function dashboardData(
  user: { id: string; timezone: string },
  period: Period,
) {
  const categories = await visibleCategories(user.id);
  const ids = categories.map((c) => c.id);
  const includedSharedIds = categories.filter((category) => category.includeShared).map((c) => c.id);
  const includedSharedSet = new Set(includedSharedIds);
  const range = periodRange(period, user.timezone);
  const prev = previousRange(period, user.timezone);

  const [rows, previousRows, budgets] = await Promise.all([
    prisma.expense.findMany({
      where: {
        categoryId: { in: ids },
        deletedAt: null,
        occurredAt: { gte: range.start, lt: range.end },
      },
      select: {
        id: true,
        categoryId: true,
        payerId: true,
        amountMinor: true,
        currency: true,
        occurredAt: true,
      },
    }),
    prisma.expense.findMany({
      where: {
        categoryId: { in: ids },
        deletedAt: null,
        occurredAt: { gte: prev.start, lt: prev.end },
      },
      select: { categoryId: true, payerId: true, amountMinor: true, currency: true },
    }),
    prisma.budget.findMany({
      where: { userId: user.id },
      select: { currency: true, amountMinor: true },
    }),
  ]);

  const mine = rows.filter((e) => e.payerId === user.id);
  const sharedRows = rows.filter(
    (e) => e.payerId !== user.id && includedSharedSet.has(e.categoryId),
  );
  const totalRows = rows.filter(
    (e) => e.payerId === user.id || includedSharedSet.has(e.categoryId),
  );

  const mineTotals = emptyTotals();
  for (const e of mine) addToTotals(mineTotals, e.currency, e.amountMinor);

  const sharedTotals = emptyTotals();
  for (const e of sharedRows) addToTotals(sharedTotals, e.currency, e.amountMinor);

  const totalTotals = emptyTotals();
  for (const e of totalRows) addToTotals(totalTotals, e.currency, e.amountMinor);

  const previousTotals = emptyTotals();
  for (const e of previousRows) {
    if (e.payerId === user.id || includedSharedSet.has(e.categoryId)) {
      addToTotals(previousTotals, e.currency, e.amountMinor);
    }
  }

  const delta: Record<string, number | null> = {};
  for (const currency of CURRENCIES) {
    delta[currency] =
      previousTotals[currency] > 0
        ? ((totalTotals[currency] - previousTotals[currency]) / previousTotals[currency]) * 100
        : null;
  }

  const byCategory = new Map<string, Totals>();
  for (const e of totalRows) {
    const totals = byCategory.get(e.categoryId) ?? emptyTotals();
    addToTotals(totals, e.currency, e.amountMinor);
    byCategory.set(e.categoryId, totals);
  }

  const categoryTotals: CategoryTotal[] = categories
    .map((c) => ({ ...c, totals: byCategory.get(c.id) ?? emptyTotals() }))
    .filter((c) => hasSpending(c.totals))
    .sort((a, b) => {
      for (const currency of CURRENCIES) {
        const difference = b.totals[currency] - a.totals[currency];
        if (difference !== 0) return difference;
      }
      return 0;
    });

  const trendMap = new Map<string, Totals>();
  for (const e of totalRows) {
    const key = dayKey(e.occurredAt, user.timezone);
    const totals = trendMap.get(key) ?? emptyTotals();
    addToTotals(totals, e.currency, e.amountMinor);
    trendMap.set(key, totals);
  }

  const days: { key: string; label: string; totals: Totals }[] = [];
  const cursor = range.startLocal;
  for (let i = 0; i < 31 && cursor.plus({ days: i }) < range.endLocal; i++) {
    const day = cursor.plus({ days: i });
    const key = day.toFormat("yyyy-LL-dd");
    days.push({
      key,
      label: day.toFormat("d"),
      totals: trendMap.get(key) ?? emptyTotals(),
    });
  }

  const recent = await prisma.expense.findMany({
    where: {
      categoryId: { in: ids },
      deletedAt: null,
      OR: [{ payerId: user.id }, { categoryId: { in: includedSharedIds } }],
    },
    orderBy: { occurredAt: "desc" },
    take: 5,
    include: {
      category: { select: { name: true, color: true } },
      payer: { select: { displayName: true } },
    },
  });

  const budgetsByCurrency: Record<string, number | null> = {};
  for (const currency of CURRENCIES) budgetsByCurrency[currency] = null;
  for (const budget of budgets) {
    if (budget.currency in budgetsByCurrency) {
      budgetsByCurrency[budget.currency] = Number(budget.amountMinor);
    }
  }

  return {
    categories,
    categoryTotals,
    mine: mineTotals,
    shared: sharedTotals,
    total: totalTotals,
    delta,
    days,
    recent,
    budgets: budgetsByCurrency,
    period,
  };
}
