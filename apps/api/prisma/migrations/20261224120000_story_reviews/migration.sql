-- Business Stories F2 (approvals): a review state on editors' drafts, the
-- review history and two notification types. Additive: no row changes.
-- CreateEnum
CREATE TYPE "StoryReviewState" AS ENUM ('IN_REVIEW', 'APPROVED', 'REJECTED', 'CHANGES_REQUESTED');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'STORY_REVIEW_REQUEST';
ALTER TYPE "NotificationType" ADD VALUE 'STORY_REVIEW_RESULT';

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "reviewState" "StoryReviewState",
ADD COLUMN     "reviewedByUserId" TEXT;

-- CreateTable
CREATE TABLE "StoryReview" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "byUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "reason" VARCHAR(300),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryReview_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoryReview_storyId_createdAt_idx" ON "StoryReview"("storyId", "createdAt");

-- CreateIndex
CREATE INDEX "StoryReview_businessIdentityId_createdAt_idx" ON "StoryReview"("businessIdentityId", "createdAt");

-- CreateIndex
CREATE INDEX "Story_identityId_reviewState_idx" ON "Story"("identityId", "reviewState");

