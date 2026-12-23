-- Recovery: turn off one admin's 2-step sign-in from the server
--
-- WHEN: only when no Owner can do it in the portal (فريق الإدارة والأدوار ›
-- «إعادة ضبط التحقق بخطوتين»), e.g. the only Owner lost both their phone and
-- their backup codes. Everyone else: ask an Owner.
--
-- WHAT: deletes the admin's AdminTwoStep row (they set 2-step up again at
-- their next sign-in) and writes ADMIN_TWO_STEP_RESET to the audit log as
-- a SYSTEM action, so the reset is visible there. The audit triggers fill
-- in seq, at and the hash chain.
--
-- Usage, on the server, with the admin's email:
--   psql "$DATABASE_URL" -v email='owner@example.com' -f reset_admin_two_step.sql
-- It changes nothing if the email isn't an admin with 2-step.

BEGIN;

WITH target AS (
  SELECT u."id" FROM "User" u
  JOIN "AdminTwoStep" t ON t."userId" = u."id"
  WHERE u."email" = :'email' AND u."isAdmin" = true
),
removed AS (
  DELETE FROM "AdminTwoStep" WHERE "userId" IN (SELECT "id" FROM target)
  RETURNING "userId"
)
INSERT INTO "AdminAuditEvent" ("id", "actorType", "action", "targetType", "targetId", "targetUserId", "reason")
SELECT gen_random_uuid()::text, 'SYSTEM', 'ADMIN_TWO_STEP_RESET', 'ADMIN', "userId", "userId",
       'Reset from the server (reset_admin_two_step.sql)'
FROM removed;

COMMIT;
