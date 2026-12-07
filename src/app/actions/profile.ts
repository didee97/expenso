"use server";

import { revalidatePath } from "next/cache";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { hashPassword, verifyPassword } from "@/lib/crypto";
import { destroyOtherSessions } from "@/lib/session";
import { logActivity } from "@/lib/activity";
import { toMinor } from "@/lib/money";
import { isCurrency } from "@/lib/config";

export type ProfileState = { error?: string; ok?: boolean } | undefined;

export async function updatePreferences(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const preferredCurrency = String(formData.get("preferredCurrency") ?? "MMK");

  if (!isCurrency(preferredCurrency)) {
    return { error: "Pick a supported currency." };
  }

  const budgetInput = String(formData.get("mmkBudget") ?? "").trim();
  let mmkBudget: number | null = null;
  if (budgetInput) {
    mmkBudget = toMinor(budgetInput);
    if (mmkBudget === null) return { error: "That budget does not look right." };
  }

  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: user.id },
      data: { preferredCurrency },
    });

    if (mmkBudget === null) {
      await tx.budget.deleteMany({ where: { userId: user.id, currency: "MMK" } });
    } else {
      await tx.budget.upsert({
        where: { userId_currency: { userId: user.id, currency: "MMK" } },
        create: { userId: user.id, currency: "MMK", amountMinor: BigInt(mmkBudget) },
        update: { amountMinor: BigInt(mmkBudget) },
      });
    }

    // Budgets are MMK-only now; remove any per-currency budgets from older data.
    await tx.budget.deleteMany({ where: { userId: user.id, currency: { not: "MMK" } } });
  });

  revalidatePath("/");
  revalidatePath("/you");
  return { ok: true };
}

export async function changePassword(_prev: ProfileState, formData: FormData): Promise<ProfileState> {
  const user = await requireUser();
  const current = String(formData.get("currentPassword") ?? "");
  const next = String(formData.get("newPassword") ?? "");

  if (next.length < 10) return { error: "The new password needs at least 10 characters." };
  if (!(await verifyPassword(current, user.passwordHash))) {
    return { error: "Your current password is not correct." };
  }

  await prisma.user.update({
    where: { id: user.id },
    data: { passwordHash: await hashPassword(next) },
  });
  await destroyOtherSessions(user.id);

  await logActivity({ actorId: user.id, type: "password.changed" });
  return { ok: true };
}
