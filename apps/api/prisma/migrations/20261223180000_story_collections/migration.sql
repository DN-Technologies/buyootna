-- Business Stories F5 (story collections): a new table and a nullable
-- Story.collectionId. Additive: no existing row or column changes.
-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "collectionId" TEXT;

-- CreateTable
CREATE TABLE "StoryCollection" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "campaignId" TEXT,
    "title" VARCHAR(60),
    "publishedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryCollection_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoryCollection_businessIdentityId_publishedAt_idx" ON "StoryCollection"("businessIdentityId", "publishedAt");

-- CreateIndex
CREATE INDEX "Story_collectionId_idx" ON "Story"("collectionId");

-- AddForeignKey
ALTER TABLE "StoryCollection" ADD CONSTRAINT "StoryCollection_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryCollection" ADD CONSTRAINT "StoryCollection_campaignId_fkey" FOREIGN KEY ("campaignId") REFERENCES "Campaign"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Story" ADD CONSTRAINT "Story_collectionId_fkey" FOREIGN KEY ("collectionId") REFERENCES "StoryCollection"("id") ON DELETE SET NULL ON UPDATE CASCADE;

