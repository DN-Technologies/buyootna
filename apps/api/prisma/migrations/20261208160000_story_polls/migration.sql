-- Business Stories B2 «استطلاع»: story polls and their votes. Additive only:
-- two new tables.

-- CreateTable
CREATE TABLE "StoryPoll" (
    "storyId" TEXT NOT NULL,
    "question" VARCHAR(80) NOT NULL,
    "options" TEXT[],
    "showResults" BOOLEAN NOT NULL DEFAULT true,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryPoll_pkey" PRIMARY KEY ("storyId")
);

-- CreateTable
CREATE TABLE "StoryPollVote" (
    "storyId" TEXT NOT NULL,
    "voterIdentityId" TEXT NOT NULL,
    "option" SMALLINT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryPollVote_pkey" PRIMARY KEY ("storyId","voterIdentityId")
);

-- CreateIndex
CREATE INDEX "StoryPollVote_storyId_createdAt_idx" ON "StoryPollVote"("storyId", "createdAt");

-- CreateIndex
CREATE INDEX "StoryPollVote_voterIdentityId_idx" ON "StoryPollVote"("voterIdentityId");

-- AddForeignKey
ALTER TABLE "StoryPoll" ADD CONSTRAINT "StoryPoll_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryPollVote" ADD CONSTRAINT "StoryPollVote_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "StoryPoll"("storyId") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryPollVote" ADD CONSTRAINT "StoryPollVote_voterIdentityId_fkey" FOREIGN KEY ("voterIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

