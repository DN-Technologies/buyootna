-- The `stories-new-indicator` feature flag, OFF.
-- «القصص»'s animated icon on the individual home (Figma 11618:24844): a green
-- ring and dot when stories were published since the last visit. TESTERS on
-- the dev server for Buyootna Beta, OFF in production until the owner asks.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('stories-new-indicator', 'Stories: animated «القصص» icon on the individual home when new stories are published', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
