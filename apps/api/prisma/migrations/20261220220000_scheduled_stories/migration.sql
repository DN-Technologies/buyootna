-- Business Stories F3 «جدولة»: scheduled stories. Additive only: two enum
-- values, a nullable column and an index on Story, a new table. Nothing
-- writes any of it while the `business-stories` flag is off. The new enum
-- values aren't used in this migration (PostgreSQL refuses a value added in
-- the same transaction).

-- AlterEnum
ALTER TYPE "StoryStatus" ADD VALUE 'SCHEDULED';

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'STORY_SCHEDULE_FAILED';

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "publishAt" TIMESTAMP(3);

-- CreateTable
CREATE TABLE "StorySchedule" (
    "storyId" TEXT NOT NULL,
    "options" JSONB NOT NULL,
    "createdByUserId" TEXT NOT NULL,
    "revision" INTEGER NOT NULL DEFAULT 0,
    "claimedUntil" TIMESTAMP(3),
    "attempts" INTEGER NOT NULL DEFAULT 0,
    "failedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "StorySchedule_pkey" PRIMARY KEY ("storyId")
);

-- CreateIndex
CREATE INDEX "Story_status_publishAt_idx" ON "Story"("status", "publishAt");

-- AddForeignKey
ALTER TABLE "StorySchedule" ADD CONSTRAINT "StorySchedule_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
