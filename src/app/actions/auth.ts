"use server";

import { redirect } from "next/navigation";
import { z } from "zod";
import { prisma } from "@/lib/db";
import { hashPassword, normalizeRecoveryCode, sha256, verifyPassword } from "@/lib/crypto";
import { createSession, destroyCurrentSession } from "@/lib/session";
import { requireUser } from "@/lib/auth";
import { DEFAULT_CATEGORIES } from "@/lib/categories";
import { APP_TIMEZONE } from "@/lib/config";
import { logActivity } from "@/lib/activity";
import { newRecoveryCode } from "@/lib/crypto";

export type FormState = { error?: string; ok?: boolean } | undefined;

const usernameSchema = z
  .string()
  .trim()
  .toLowerCase()
  .regex(/^[a-z0-9_]{3,24}$/, "Use 3–24 lowercase letters, numbers or underscores.");

const registerSchema = z.object({
  username: usernameSchema,
  displayName: z.string().trim().min(1, "Tell us your name.").max(40),
  password: z.string().min(10, "Use at least 10 characters."),
  setupToken: z.string().optional(),
  joinCode: z.string().optional(),
});

const attempts = new Map<string, { count: number; resetAt: number }>();

function tooManyAttempts(key: string): boolean {
  const now = Date.now();
  const entry = attempts.get(key);
  if (!entry || entry.resetAt < now) {
    attempts.set(key, { count: 1, resetAt: now + 15 * 60 * 1000 });
    return false;
  }
  entry.count += 1;
  return entry.count > 12;
}

export async function login(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const password = String(formData.get("password") ?? "");

  if (!username || !password) return { error: "Enter your username and password." };
  if (tooManyAttempts(`login:${username}`)) {
    return { error: "Too many attempts. Try again in a few minutes." };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user || user.disabledAt) return { error: "Wrong username or password." };
  if (!(await verifyPassword(password, user.passwordHash))) {
    return { error: "Wrong username or password." };
  }

  attempts.delete(`login:${username}`);
  await createSession(user.id);
  redirect("/");
}

export async function registerFirst(_prev: FormState, formData: FormData): Promise<FormState> {
  const parsed = registerSchema.safeParse({
    username: formData.get("username"),
    displayName: formData.get("displayName"),
    password: formData.get("password"),
    setupToken: formData.get("setupToken") ?? undefined,
    joinCode: formData.get("joinCode") ?? undefined,
  });

  if (!parsed.success) return { error: parsed.error.issues[0]?.message ?? "Check the form." };

  const existing = await prisma.user.count();
  const isFirst = existing === 0;
  const setupToken = process.env.SETUP_TOKEN;
  const joinCode = process.env.JOIN_CODE;

  if (isFirst) {
    if (setupToken && parsed.data.setupToken !== setupToken) {
      return { error: "The setup token is not correct." };
    }
  } else if (!joinCode || parsed.data.joinCode !== joinCode) {
    return { error: "Registration is closed. You need the household join code." };
  }

  const passwordHash = await hashPassword(parsed.data.password);

  const user = await prisma.$transaction(async (tx) => {
    const created = await tx.user.create({
      data: {
        username: parsed.data.username,
        displayName: parsed.data.displayName,
        passwordHash,
        preferredCurrency: "MMK",
        timezone: APP_TIMEZONE,
      },
    });

    await tx.category.createMany({
      data: DEFAULT_CATEGORIES.map((c) => ({ ...c, ownerId: created.id })),
    });

    return created;
  });

  await logActivity({ actorId: user.id, type: "user.created", payload: { username: user.username } });
  await createSession(user.id);
  redirect("/");
}

export async function logout(): Promise<void> {
  await destroyCurrentSession();
  redirect("/login");
}

export async function resetPassword(_prev: FormState, formData: FormData): Promise<FormState> {
  const username = String(formData.get("username") ?? "").trim().toLowerCase();
  const code = normalizeRecoveryCode(String(formData.get("code") ?? ""));
  const password = String(formData.get("password") ?? "");

  if (!username || !code || password.length < 10) {
    return { error: "Enter your username, a recovery code and a new password of 10+ characters." };
  }

  const user = await prisma.user.findUnique({ where: { username } });
  if (!user) return { error: "That username and code do not match." };

  const match = await prisma.recoveryCode.findFirst({
    where: { userId: user.id, codeHash: sha256(code), usedAt: null },
  });
  if (!match) return { error: "That username and code do not match." };

  const passwordHash = await hashPassword(password);
  await prisma.$transaction([
    prisma.user.update({ where: { id: user.id }, data: { passwordHash } }),
    prisma.recoveryCode.update({ where: { id: match.id }, data: { usedAt: new Date() } }),
    prisma.session.deleteMany({ where: { userId: user.id } }),
  ]);

  redirect("/login?reset=1");
}

export type RecoveryState = { codes?: string[]; error?: string } | undefined;

export async function generateRecoveryCodes(
  _prev: RecoveryState,
  _formData: FormData,
): Promise<RecoveryState> {
  const user = await requireUser();
  const codes = Array.from({ length: 8 }, () => newRecoveryCode());

  await prisma.$transaction([
    prisma.recoveryCode.deleteMany({ where: { userId: user.id } }),
    prisma.recoveryCode.createMany({
      data: codes.map((code) => ({ userId: user.id, codeHash: sha256(normalizeRecoveryCode(code)) })),
    }),
  ]);

  await logActivity({ actorId: user.id, type: "recovery.generated" });
  return { codes };
}
