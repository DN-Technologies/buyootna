-- Business Stories B8 «فرصة استثمارية» (additive: a new table only)
CREATE TABLE "StoryInvestment" (
    "storyId" TEXT NOT NULL,
    "annualRent" DOUBLE PRECISION NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryInvestment_pkey" PRIMARY KEY ("storyId")
);

ALTER TABLE "StoryInvestment" ADD CONSTRAINT "StoryInvestment_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
