-- Business Stories C3 «الأسئلة»: story questions. Additive only: a new enum,
-- two NotificationType values, a defaulted column on Story, a new table.

-- CreateEnum
CREATE TYPE "StoryQuestionState" AS ENUM ('PENDING', 'ANSWERED_PRIVATE', 'ANSWERED_PUBLIC', 'HIDDEN');

-- AlterEnum
-- This migration adds more than one value to an enum.
-- With PostgreSQL versions 11 and earlier, this is not possible
-- in a single migration. This can be worked around by creating
-- multiple migrations, each migration adding only one value to
-- the enum.


ALTER TYPE "NotificationType" ADD VALUE 'STORY_QUESTION';
ALTER TYPE "NotificationType" ADD VALUE 'STORY_QUESTION_ANSWERED';

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "questionsEnabled" BOOLEAN NOT NULL DEFAULT false;

-- CreateTable
CREATE TABLE "StoryQuestion" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "askerIdentityId" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "body" VARCHAR(300) NOT NULL,
    "answer" VARCHAR(500),
    "state" "StoryQuestionState" NOT NULL DEFAULT 'PENDING',
    "answeredAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryQuestion_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoryQuestion_businessIdentityId_state_createdAt_idx" ON "StoryQuestion"("businessIdentityId", "state", "createdAt");

-- CreateIndex
CREATE INDEX "StoryQuestion_storyId_state_idx" ON "StoryQuestion"("storyId", "state");

-- CreateIndex
CREATE INDEX "StoryQuestion_askerIdentityId_storyId_createdAt_idx" ON "StoryQuestion"("askerIdentityId", "storyId", "createdAt");

-- AddForeignKey
ALTER TABLE "StoryQuestion" ADD CONSTRAINT "StoryQuestion_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryQuestion" ADD CONSTRAINT "StoryQuestion_askerIdentityId_fkey" FOREIGN KEY ("askerIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

