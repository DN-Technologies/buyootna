-- The `business-hub` feature flag, OFF. «مركز العمل» in the middle of the
-- company and office homes' top bar: what needs an answer, a few figures and
-- shortcuts, from data the app already loads. TESTERS on the dev server for
-- Buyootna Beta, OFF in production until the owner asks.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('business-hub', 'Company and office homes: «مركز العمل» in the top bar', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
