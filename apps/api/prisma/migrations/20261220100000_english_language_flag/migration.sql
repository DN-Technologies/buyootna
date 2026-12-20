-- The `english-language` feature flag, OFF.
-- The «اللغة» row (Arabic / English) in the app's settings and the guest
-- menu. TESTERS on the dev server for Buyootna Beta while the translation is
-- unfinished, OFF in production until the owner asks.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('english-language', 'App language: offer English in settings and the guest menu', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
