-- The `reels` feature flag, OFF. Reels stays as each server's env switch
-- (REELS_ENABLED / REELS_TESTER_USER_IDS) says until an admin turns the flag
-- on: either one opens reels (reels.switch.ts), so nothing closes.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('reels', 'Reels (short videos) for companies and offices', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
