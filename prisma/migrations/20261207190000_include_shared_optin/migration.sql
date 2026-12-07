-- Replace the old whole-category exclusion flag with an opt-in switch for
-- other people's spending. The default is OFF: only your own payments count.
ALTER TABLE "CategoryPreference" RENAME COLUMN "excluded" TO "includeShared";
ALTER TABLE "CategoryPreference" ALTER COLUMN "includeShared" SET DEFAULT false;
UPDATE "CategoryPreference" SET "includeShared" = false;
