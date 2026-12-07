-- «تحديث البيانات» and its daily reminder, OFF: production has real accounts,
-- and the first run would message every verified licence near or past its
-- expiry at once. An admin turns it on («مفاتيح الميزات»), testers first.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('license-renewal', 'Licence renewal («تحديث البيانات») and its 30-day reminder', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
