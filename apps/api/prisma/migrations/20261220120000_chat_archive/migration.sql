-- Archived chats: when this persona moved the chat to its «المؤرشفة» list.
-- Null = not archived, which every existing chat stays; no rows are rewritten.
ALTER TABLE "ConversationParticipant" ADD COLUMN "archivedAt" TIMESTAMP(3);

-- The `chat-archive` feature flag, OFF. While it is off for an account the
-- API treats all its chats as not archived (list, pushes, icon number).
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('chat-archive', 'Chats: archive a chat into «المؤرشفة», silent until unarchived', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
