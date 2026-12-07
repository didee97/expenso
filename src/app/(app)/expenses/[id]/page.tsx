import Link from "next/link";
import { notFound } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { prisma } from "@/lib/db";
import { categoryAccess, canWrite } from "@/lib/access";
import { preferredCurrencyFor } from "@/lib/money";
import { isCurrency } from "@/lib/config";
import { toLocalInputValue } from "@/lib/dates";
import { ExpenseForm } from "@/components/ExpenseForm";
import { deleteExpense } from "@/app/actions/expenses";

export const metadata = { title: "Edit expense" };

export default async function EditExpensePage({ params }: { params: Promise<{ id: string }> }) {
  const user = await requireUser();
  const { id } = await params;

  const expense = await prisma.expense.findUnique({ where: { id } });
  if (!expense || expense.deletedAt) notFound();

  const access = await categoryAccess(user.id, expense.categoryId);
  if (!access.category || !canWrite(access.role)) notFound();
  if (access.role === "contributor" && expense.payerId !== user.id) notFound();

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
        <Link href={`/categories/${expense.categoryId}`} className="iconbtn" aria-label="Back">←</Link>
        <span className="eyebrow">Edit expense</span>
        <span className="ghost" />
      </div>

      <ExpenseForm
        mode="edit"
        categories={categories.map((c) => ({
          id: c.id,
          name: c.name,
          color: c.color,
          ownerName: c.owner.displayName,
          shared: c.ownerId !== user.id,
        }))}
        defaultCurrency={preferredCurrencyFor(user)}
        nowLocal={toLocalInputValue(new Date(), user.timezone)}
        expense={{
          id: expense.id,
          amountMinor: Number(expense.amountMinor),
          currency: isCurrency(expense.currency) ? expense.currency : "MMK",
          categoryId: expense.categoryId,
          occurredAtLocal: toLocalInputValue(expense.occurredAt, user.timezone),
          note: expense.note,
        }}
      />

      <form action={deleteExpense} style={{ marginTop: 18 }}>
        <input type="hidden" name="expenseId" value={expense.id} />
        <input type="hidden" name="redirectTo" value={`/categories/${expense.categoryId}`} />
        <button className="btn btn-danger btn-block">Delete expense</button>
      </form>
    </main>
  );
}
