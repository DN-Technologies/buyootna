-- «أرشفة لهذا الإعلان فقط»: the ad or request the chat was archived for
-- ('property:<id>' / 'request:<id>'). A message about anything else brings it
-- back. Null = the whole chat, as every chat archived so far.
ALTER TABLE "ConversationParticipant" ADD COLUMN "archivedTopic" TEXT;
