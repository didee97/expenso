try {
  process.loadEnvFile(".env");
} catch {
  /* env comes from the container */
}

import { PrismaClient } from "@prisma/client";
import { hashPassword } from "../src/lib/crypto";
import { DEFAULT_CATEGORIES } from "../src/lib/categories";

const prisma = new PrismaClient();

async function main() {
  const args = process.argv.slice(2);
  const ifMissing = args.includes("--if-missing");
  const positional = args.filter((a) => !a.startsWith("--"));
  const [username, password, displayName] = positional;

  if (!username || !password) {
    console.error("Usage: npm run user:create -- <username> <password> [displayName] [--if-missing]");
    process.exit(1);
  }
  if (password.length < 10) {
    console.error("Password must be at least 10 characters.");
    process.exit(1);
  }

  const normalized = username.trim().toLowerCase();
  const existing = await prisma.user.findUnique({ where: { username: normalized } });
  if (existing) {
    if (ifMissing) {
      console.log(`Account @${normalized} already exists.`);
      return;
    }
    console.error(`Account @${normalized} already exists.`);
    process.exit(1);
  }

  const timezone = process.env.APP_TIMEZONE ?? "Asia/Yangon";

  const user = await prisma.user.create({
    data: {
      username: normalized,
      displayName: (displayName ?? normalized).slice(0, 40),
      passwordHash: await hashPassword(password),
      preferredCurrency: "MMK",
      timezone,
    },
  });

  await prisma.category.createMany({
    data: DEFAULT_CATEGORIES.map((c) => ({ ...c, ownerId: user.id })),
  });

  console.log(`Created @${user.username} with ${DEFAULT_CATEGORIES.length} default categories.`);
}

main()
  .catch((error) => {
    console.error(error);
    process.exit(1);
  })
  .finally(() => prisma.$disconnect());
