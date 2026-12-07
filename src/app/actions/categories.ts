"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { categoryAccess, canManage } from "@/lib/access";
import { logActivity } from "@/lib/activity";

export type CategoryState = { error?: string; ok?: boolean } | undefined;

const schema = z.object({
  name: z.string().trim().min(1, "Give the category a name.").max(32),
  color: z.string().regex(/^#[0-9a-fA-F]{6}$/, "Pick a colour."),
});

export async function createCategory(_prev: CategoryState, formData: FormData): Promise<CategoryState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    name: formData.get("name"),
    color: formData.get("color") ?? "#B07D2A",
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const duplicate = await prisma.category.findFirst({
    where: { ownerId: user.id, name: parsed.data.name },
  });
  if (duplicate) {
    if (!duplicate.archivedAt) return { error: "You already have a category with that name." };

    await prisma.category.update({
      where: { id: duplicate.id },
      data: { archivedAt: null, color: parsed.data.color },
    });
    await logActivity({ actorId: user.id, type: "category.restored", categoryId: duplicate.id });
    revalidatePath("/categories");
    revalidatePath("/");
    revalidatePath("/add");
    return { ok: true };
  }

  const count = await prisma.category.count({ where: { ownerId: user.id } });
  const category = await prisma.category.create({
    data: {
      ownerId: user.id,
      name: parsed.data.name,
      color: parsed.data.color,
      sortOrder: count,
    },
  });

  await logActivity({ actorId: user.id, type: "category.created", categoryId: category.id });
  revalidatePath("/categories");
  revalidatePath("/");
  revalidatePath("/add");
  return { ok: true };
}

export async function setCategoryExcluded(formData: FormData): Promise<void> {
  const user = await requireUser();
  const categoryId = String(formData.get("categoryId") ?? "");
  const excluded = String(formData.get("excluded") ?? "") === "1";

  const access = await categoryAccess(user.id, categoryId);
  if (!access.category || access.role === "owner") return;

  await prisma.categoryPreference.upsert({
    where: { userId_categoryId: { userId: user.id, categoryId: access.category.id } },
    create: { userId: user.id, categoryId: access.category.id, excluded },
    update: { excluded },
  });

  revalidatePath("/");
  revalidatePath("/categories");
  revalidatePath("/shared");
  revalidatePath(`/categories/${access.category.id}`);
}

export async function archiveCategory(formData: FormData): Promise<void> {
  const user = await requireUser();
  const categoryId = String(formData.get("categoryId") ?? "");
  const access = await categoryAccess(user.id, categoryId);
  if (!access.category || !canManage(access.role)) return;

  await prisma.category.update({
    where: { id: access.category.id },
    data: { archivedAt: new Date() },
  });

  await logActivity({ actorId: user.id, type: "category.archived", categoryId: access.category.id });
  revalidatePath("/categories");
  revalidatePath("/");
  revalidatePath("/add");
  redirect("/categories");
}
