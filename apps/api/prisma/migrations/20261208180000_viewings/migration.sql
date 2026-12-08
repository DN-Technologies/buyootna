-- Business Stories B3 «حجز معاينة»: weekly viewing hours, and viewings booked
-- from a story as chat appointments. Additive only: a new table, three
-- nullable columns on ChatProposal, a partial unique index.

-- AlterTable
ALTER TABLE "ChatProposal" ADD COLUMN     "viewingBusinessId" TEXT,
ADD COLUMN     "viewingPropertyId" TEXT,
ADD COLUMN     "viewingStoryId" TEXT;

-- CreateTable
CREATE TABLE "ViewingWindow" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "weekday" SMALLINT NOT NULL,
    "startMinute" SMALLINT NOT NULL,
    "endMinute" SMALLINT NOT NULL,
    "slotMinutes" SMALLINT NOT NULL DEFAULT 30,

    CONSTRAINT "ViewingWindow_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "ViewingWindow_businessIdentityId_weekday_idx" ON "ViewingWindow"("businessIdentityId", "weekday");

-- AddForeignKey
ALTER TABLE "ViewingWindow" ADD CONSTRAINT "ViewingWindow_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- One waiting or accepted booking per business and time (a second
-- customer on the same slot is refused)
CREATE UNIQUE INDEX "ChatProposal_viewing_slot" ON "ChatProposal"("viewingBusinessId", "scheduledAt")
WHERE "viewingBusinessId" IS NOT NULL AND "status" IN ('PENDING', 'ACCEPTED');
