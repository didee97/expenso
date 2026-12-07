"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { requireUser } from "@/lib/auth";
import { categoryAccess, canManage } from "@/lib/access";
import { logActivity } from "@/lib/activity";

export type ShareState = { error?: string; ok?: boolean } | undefined;

const schema = z.object({
  categoryId: z.string().min(1),
  username: z.string().trim().toLowerCase().min(1, "Enter a username."),
  role: z.enum(["viewer", "contributor"]),
});

export async function shareCategory(_prev: ShareState, formData: FormData): Promise<ShareState> {
  const user = await requireUser();
  const parsed = schema.safeParse({
    categoryId: formData.get("categoryId"),
    username: formData.get("username"),
    role: formData.get("role"),
  });
  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const access = await categoryAccess(user.id, parsed.data.categoryId);
  if (!access.category || !canManage(access.role)) {
    return { error: "Only the owner can share this category." };
  }

  const target = await prisma.user.findUnique({ where: { username: parsed.data.username } });
  if (!target || target.disabledAt) return { error: "No account with that username." };
  if (target.id === user.id) return { error: "That is you. Share with someone else." };

  await prisma.categoryGrant.upsert({
    where: { categoryId_granteeId: { categoryId: access.category.id, granteeId: target.id } },
    create: {
      categoryId: access.category.id,
      granteeId: target.id,
      role: parsed.data.role,
    },
    update: { role: parsed.data.role, revokedAt: null },
  });

  await logActivity({
    actorId: user.id,
    type: "grant.created",
    categoryId: access.category.id,
    payload: { grantee: target.username, role: parsed.data.role },
  });

  revalidatePath(`/categories/${access.category.id}`);
  revalidatePath("/shared");
  revalidatePath("/");
  return { ok: true };
}

export async function revokeGrant(formData: FormData): Promise<void> {
  const user = await requireUser();
  const grantId = String(formData.get("grantId") ?? "");

  const grant = await prisma.categoryGrant.findUnique({
    where: { id: grantId },
    include: { category: { select: { id: true, ownerId: true } } },
  });
  if (!grant || grant.category.ownerId !== user.id || grant.revokedAt) return;

  await prisma.categoryGrant.update({
    where: { id: grant.id },
    data: { revokedAt: new Date() },
  });

  await prisma.categoryPreference.deleteMany({
    where: { categoryId: grant.category.id, userId: grant.granteeId },
  });

  await logActivity({
    actorId: user.id,
    type: "grant.revoked",
    categoryId: grant.category.id,
    payload: { granteeId: grant.granteeId },
  });

  revalidatePath(`/categories/${grant.category.id}`);
  revalidatePath("/shared");
  revalidatePath("/activity");
  revalidatePath("/");
}
