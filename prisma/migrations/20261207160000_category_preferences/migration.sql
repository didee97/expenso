-- Per-recipient preference: hide a shared category from that user's totals and budget.
CREATE TABLE "CategoryPreference" (
    "id" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "categoryId" TEXT NOT NULL,
    "excluded" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    CONSTRAINT "CategoryPreference_pkey" PRIMARY KEY ("id")
);

CREATE UNIQUE INDEX "CategoryPreference_userId_categoryId_key" ON "CategoryPreference"("userId", "categoryId");
CREATE INDEX "CategoryPreference_userId_idx" ON "CategoryPreference"("userId");

ALTER TABLE "CategoryPreference" ADD CONSTRAINT "CategoryPreference_userId_fkey"
    FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "CategoryPreference" ADD CONSTRAINT "CategoryPreference_categoryId_fkey"
    FOREIGN KEY ("categoryId") REFERENCES "Category"("id") ON DELETE CASCADE ON UPDATE CASCADE;
