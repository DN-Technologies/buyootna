-- PropertyDeletionLog.userId was the pre-persona owner of the log; nothing
-- reads or writes it any more. Before dropping it, give any old row that
-- only has the user its persona: the user's first (oldest) identity, so the
-- «العقارات المباعة» count (by identityId) keeps those rows.
UPDATE "PropertyDeletionLog" AS l
SET "identityId" = (
  SELECT i."id" FROM "Identity" i
  WHERE i."userId" = l."userId"
  ORDER BY i."createdAt" ASC, i."id" ASC
  LIMIT 1
)
WHERE l."identityId" IS NULL AND l."userId" IS NOT NULL;

-- AlterTable
ALTER TABLE "PropertyDeletionLog" DROP COLUMN "userId";
