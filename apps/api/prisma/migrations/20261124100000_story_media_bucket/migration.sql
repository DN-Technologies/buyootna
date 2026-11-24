-- Where a story's files are kept. Null: the default bucket (Stockholm),
-- so every existing story and highlight keeps loading from it. New stories
-- go to the stories bucket when configured (UAE, me-central-1).
ALTER TABLE "Story" ADD COLUMN "mediaBucket" TEXT;
ALTER TABLE "Story" ADD COLUMN "mediaRegion" TEXT;
