"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { categoryAccess, canWrite } from "@/lib/access";
import { logActivity } from "@/lib/activity";
import { toMinor } from "@/lib/money";
import { parseLocalInput } from "@/lib/dates";
import { isCurrency } from "@/lib/config";

export type ExpenseState = { error?: string } | undefined;

const schema = z.object({
  amount: z.string().min(1, "Enter an amount."),
  currency: z.string().refine(isCurrency, "Pick a supported currency."),
  categoryId: z.string().min(1, "Pick a category."),
  occurredAt: z.string().optional(),
  note: z.string().max(280).optional(),
});

function revalidateAll(categoryId?: string) {
  revalidatePath("/");
  revalidatePath("/categories");
  revalidatePath("/shared");
  revalidatePath("/activity");
  if (categoryId) revalidatePath(`/categories/${categoryId}`);
}

export async function createExpense(_prev: ExpenseState, formData: FormData): Promise<ExpenseState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    amount: formData.get("amount"),
    currency: formData.get("currency"),
    categoryId: formData.get("categoryId"),
    occurredAt: formData.get("occurredAt") ?? undefined,
    note: formData.get("note") ?? undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const amountMinor = toMinor(parsed.data.amount);
  if (!amountMinor) return { error: "That amount does not look right." };

  const access = await categoryAccess(user.id, parsed.data.categoryId);
  if (!access.category || !canWrite(access.role)) {
    return { error: "You cannot add an expense to that category." };
  }

  const occurredAt = parsed.data.occurredAt
    ? parseLocalInput(parsed.data.occurredAt, user.timezone)
    : new Date();
  if (!occurredAt) return { error: "That date does not look right." };

  const expense = await prisma.expense.create({
    data: {
      categoryId: access.category.id,
      payerId: user.id,
      amountMinor: BigInt(amountMinor),
      currency: parsed.data.currency,
      occurredAt,
      note: parsed.data.note?.trim() || null,
      createdById: user.id,
    },
  });

  await logActivity({
    actorId: user.id,
    type: "expense.created",
    categoryId: access.category.id,
    expenseId: expense.id,
    payload: { amountMinor, currency: parsed.data.currency, title: parsed.data.note ?? "" },
  });

  revalidateAll(access.category.id);
  redirect(`/categories/${access.category.id}?added=1`);
}

export async function updateExpense(_prev: ExpenseState, formData: FormData): Promise<ExpenseState> {
  const user = await requireUser();
  const expenseId = String(formData.get("expenseId") ?? "");
  const parsed = schema.safeParse({
    amount: formData.get("amount"),
    currency: formData.get("currency"),
    categoryId: formData.get("categoryId"),
    occurredAt: formData.get("occurredAt") ?? undefined,
    note: formData.get("note") ?? undefined,
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const existing = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!existing || existing.deletedAt) return { error: "That expense no longer exists." };

  const access = await categoryAccess(user.id, existing.categoryId);
  if (!access.category || !canWrite(access.role)) {
    return { error: "You cannot edit that expense." };
  }
  if (access.role === "contributor" && existing.payerId !== user.id) {
    return { error: "You can only edit expenses you added." };
  }

  let targetCategoryId = existing.categoryId;
  if (parsed.data.categoryId !== existing.categoryId) {
    const target = await categoryAccess(user.id, parsed.data.categoryId);
    if (!target.category || !canWrite(target.role)) {
      return { error: "You cannot move the expense to that category." };
    }
    targetCategoryId = target.category.id;
  }

  const amountMinor = toMinor(parsed.data.amount);
  if (!amountMinor) return { error: "That amount does not look right." };

  const occurredAt = parsed.data.occurredAt
    ? parseLocalInput(parsed.data.occurredAt, user.timezone)
    : existing.occurredAt;
  if (!occurredAt) return { error: "That date does not look right." };

  await prisma.expense.update({
    where: { id: existing.id },
    data: {
      categoryId: targetCategoryId,
      amountMinor: BigInt(amountMinor),
      currency: parsed.data.currency,
      occurredAt,
      note: parsed.data.note?.trim() || null,
      updatedById: user.id,
      version: { increment: 1 },
    },
  });

  await logActivity({
    actorId: user.id,
    type: "expense.updated",
    categoryId: targetCategoryId,
    expenseId: existing.id,
    payload: {
      amountMinor,
      currency: parsed.data.currency,
      fromCategoryId: existing.categoryId,
      toCategoryId: targetCategoryId,
    },
  });

  revalidateAll(existing.categoryId);
  if (targetCategoryId !== existing.categoryId) revalidatePath(`/categories/${targetCategoryId}`);
  redirect(`/categories/${targetCategoryId}?updated=1`);
}

export async function deleteExpense(formData: FormData): Promise<void> {
  const user = await requireUser();
  const expenseId = String(formData.get("expenseId") ?? "");
  const redirectTo = String(formData.get("redirectTo") ?? "");

  const existing = await prisma.expense.findUnique({ where: { id: expenseId } });
  if (!existing || existing.deletedAt) return;

  const access = await categoryAccess(user.id, existing.categoryId);
  if (!access.category || !canWrite(access.role)) return;
  if (access.role === "contributor" && existing.payerId !== user.id) return;

  await prisma.expense.update({
    where: { id: existing.id },
    data: { deletedAt: new Date(), updatedById: user.id, version: { increment: 1 } },
  });

  await logActivity({
    actorId: user.id,
    type: "expense.deleted",
    categoryId: existing.categoryId,
    expenseId: existing.id,
  });

  revalidateAll(existing.categoryId);
  if (redirectTo.startsWith("/")) redirect(redirectTo);
}
