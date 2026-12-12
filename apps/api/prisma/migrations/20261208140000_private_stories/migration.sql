-- Business Stories A1: private stories. Additive only: a column with a constant
-- default (no table rewrite on Postgres 11+), a nullable column, a new table.
-- CreateEnum
CREATE TYPE "StoryAudience" AS ENUM ('EVERYONE', 'ALL_CLIENTS', 'SELECTED');

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "audience" "StoryAudience" NOT NULL DEFAULT 'EVERYONE',
ADD COLUMN     "audienceSpec" JSONB;

-- CreateTable
CREATE TABLE "StoryAudienceMember" (
    "storyId" TEXT NOT NULL,
    "viewerIdentityId" TEXT NOT NULL,
    "reason" VARCHAR(64) NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryAudienceMember_pkey" PRIMARY KEY ("storyId","viewerIdentityId")
);

-- CreateIndex
CREATE INDEX "StoryAudienceMember_viewerIdentityId_storyId_idx" ON "StoryAudienceMember"("viewerIdentityId", "storyId");

-- AddForeignKey
ALTER TABLE "StoryAudienceMember" ADD CONSTRAINT "StoryAudienceMember_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryAudienceMember" ADD CONSTRAINT "StoryAudienceMember_viewerIdentityId_fkey" FOREIGN KEY ("viewerIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

