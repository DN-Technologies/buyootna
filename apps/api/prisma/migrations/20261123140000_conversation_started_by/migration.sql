-- Who opened a chat: until its first message only they list it (QA High:
-- opening a chat showed the other side who looked). Nullable, no backfill.
ALTER TABLE "Conversation" ADD COLUMN "startedByIdentityId" TEXT;
