-- Business Stories E2 (campaign analytics): a nullable Lead.campaignId and
-- two new tables. Additive: no existing row or column changes.


-- AlterTable
ALTER TABLE "Lead" ADD COLUMN     "campaignId" TEXT;

-- CreateTable
CREATE TABLE "CampaignViewer" (
    "campaignId" TEXT NOT NULL,
    "viewerIdentityId" TEXT NOT NULL,
    "firstViewedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "engagedAt" TIMESTAMP(3),
    CONSTRAINT "CampaignViewer_pkey" PRIMARY KEY ("campaignId","viewerIdentityId")
);

-- CreateTable
CREATE TABLE "CampaignStoryResult" (
    "campaignId" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "mediaType" "StoryMediaType" NOT NULL,
    "publishedAt" TIMESTAMP(3),
    "views" INTEGER NOT NULL,
    "interested" INTEGER NOT NULL,
    "details" INTEGER NOT NULL,
    "questions" INTEGER NOT NULL,
    "votes" INTEGER NOT NULL,
    "viewings" INTEGER NOT NULL,
    "savedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT "CampaignStoryResult_pkey" PRIMARY KEY ("campaignId","storyId")
);

-- CreateIndex
CREATE INDEX "Lead_campaignId_idx" ON "Lead"("campaignId");

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignViewer" ADD CONSTRAINT "CampaignViewer_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignViewer" ADD CONSTRAINT "CampaignViewer_viewerIdentityId_fkey" FOREIGN KEY ("viewerIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CampaignStoryResult" ADD CONSTRAINT "CampaignStoryResult_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE CASCADE ON UPDATE CASCADE;
