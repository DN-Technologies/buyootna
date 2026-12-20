-- The `admin-v2-access` feature flag, OFF. In the admin portal: «فريق
-- الإدارة والأدوار» in the side menu and the new سجل العمليات (filters by
-- actor, action, target and dates, and the chain check). The server's
-- permission checks don't depend on it. TESTERS on the dev server, OFF in
-- production until the owner asks.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('admin-v2-access', 'Admin portal: team and roles page, new audit log view', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
