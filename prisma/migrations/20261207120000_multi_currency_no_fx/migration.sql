-- Currencies are independent. There is no exchange rate or base amount.

-- One optional monthly budget per user and currency.
CREATE TABLE "Budget" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "currency" TEXT NOT NULL,
    "amountMinor" BIGINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "Budget_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "Budget_userId_currency_key" ON "Budget"("userId", "currency");
CREATE INDEX "Budget_userId_idx" ON "Budget"("userId");

ALTER TABLE "Budget" ADD CONSTRAINT "Budget_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- Preserve any existing budget in the old base currency.
INSERT INTO "Budget" ("id", "userId", "currency", "amountMinor", "createdAt", "updatedAt")
SELECT 'budget_' || "id", "id", "baseCurrency", "monthlyBudgetMinor", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "User"
WHERE "monthlyBudgetMinor" IS NOT NULL;

-- Display currency becomes the default entry currency.
ALTER TABLE "User" RENAME COLUMN "displayCurrency" TO "preferredCurrency";

ALTER TABLE "User" DROP COLUMN "baseCurrency";
ALTER TABLE "User" DROP COLUMN "monthlyBudgetMinor";

ALTER TABLE "Expense" DROP COLUMN "fxRate";
ALTER TABLE "Expense" DROP COLUMN "baseAmountMinor";
