import { prisma } from "@/lib/db";
import type { Prisma } from "@prisma/client";

export async function logActivity(input: {
  actorId: string;
  type: string;
  categoryId?: string | null;
  expenseId?: string | null;
  payload?: Prisma.InputJsonValue;
}) {
  await prisma.activityEvent.create({
    data: {
      actorId: input.actorId,
      type: input.type,
      categoryId: input.categoryId ?? null,
      expenseId: input.expenseId ?? null,
      payload: input.payload,
    },
  });
}
