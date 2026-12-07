import Link from "next/link";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { preferredCurrencyFor } from "@/lib/money";
import { toLocalInputValue } from "@/lib/dates";
import { ExpenseForm } from "@/components/ExpenseForm";

export const metadata = { title: "New expense" };

export default async function AddPage({
  searchParams,
}: {
  searchParams: Promise<{ category?: string }>;
}) {
  const user = await requireUser();
  const params = await searchParams;

  const categories = await prisma.category.findMany({
    where: {
      archivedAt: null,
      OR: [
        { ownerId: user.id },
        { grants: { some: { granteeId: user.id, revokedAt: null, role: "contributor" } } },
      ],
    },
    orderBy: [{ sortOrder: "asc" }, { createdAt: "asc" }],
    select: {
      id: true,
      name: true,
      color: true,
      ownerId: true,
      owner: { select: { displayName: true } },
    },
  });

  return (
    <main className="page">
      <div className="sheet-head">
        <Link href="/" className="iconbtn" aria-label="Close">✕</Link>
        <span className="eyebrow">New expense</span>
        <span className="ghost">{user.timezone.split("/")[1]?.replace("_", " ")}</span>
      </div>

      <ExpenseForm
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          ownerName: c.owner.displayName,
          shared: c.ownerId !== user.id,
        }))}
        defaultCurrency={preferredCurrencyFor(user)}
        nowLocal={toLocalInputValue(new Date(), user.timezone)}
        defaultCategoryId={params.category}
      />
    </main>
  );
}
