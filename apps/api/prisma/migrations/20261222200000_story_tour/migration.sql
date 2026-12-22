-- Business Stories B4 «جولة فيديو» (additive: a new table only)
CREATE TABLE "StoryTour" (
    "storyId" TEXT NOT NULL,
    "chapters" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryTour_pkey" PRIMARY KEY ("storyId")
);

ALTER TABLE "StoryTour" ADD CONSTRAINT "StoryTour_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
