-- Business Stories E3: campaign states. Additive: a notice type, a nullable
-- column on Story (no rewrite) and two indexes on Campaign.
-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'CAMPAIGN_UPDATE';

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "campaignPausedAt" TIMESTAMP(3);

-- CreateIndex
CREATE INDEX "Campaign_status_startsAt_idx" ON "Campaign"("status", "startsAt");

-- CreateIndex
CREATE INDEX "Campaign_status_endsAt_idx" ON "Campaign"("status", "endsAt");

