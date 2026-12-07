import { prisma } from "@/lib/db";

export type Role = "owner" | "viewer" | "contributor";

export async function categoryAccess(userId: string, categoryId: string) {
  const category = await prisma.category.findFirst({
    where: { id: categoryId, archivedAt: null },
    include: {
      owner: { select: { id: true, displayName: true, username: true } },
      grants: { where: { granteeId: userId, revokedAt: null } },
    },
  });

  if (!category) return { category: null, role: null as Role | null };
  if (category.ownerId === userId) return { category, role: "owner" as Role };

  const grant = category.grants[0];
  return {
    category,
    role: grant ? ((grant.role as Role) ?? "viewer") : (null as Role | null),
  };
}

export function canView(role: Role | null): boolean {
  return role !== null;
}

export function canWrite(role: Role | null): boolean {
  return role === "owner" || role === "contributor";
}

export function canManage(role: Role | null): boolean {
  return role === "owner";
}
