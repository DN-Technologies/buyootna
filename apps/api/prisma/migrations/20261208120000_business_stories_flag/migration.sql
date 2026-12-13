-- The `business-stories` feature flag, OFF (docs/business-stories/README.md).
-- Each Business Stories feature (audiences, leads, campaigns…) ships behind
-- it: TESTERS on the dev server for Buyootna Beta, OFF in production until
-- the owner asks for it.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('business-stories', 'Business Stories: audiences, leads, campaigns for companies and offices', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
