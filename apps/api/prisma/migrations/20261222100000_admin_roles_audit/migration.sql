-- Super Admin plan, P0-1 and P0-2: admin roles and permissions, and an
-- audit log that can be trusted. Additive only: three new tables, their
-- triggers and functions, a seed of the nine starting roles, every current
-- admin made Owner (so nothing changes for anyone until roles are
-- assigned; provisional until the owner confirms decision D2), and a copy
-- of every AdminActionLog row into the new log. AdminActionLog itself is
-- untouched and keeps being written.

-- CreateTable
CREATE TABLE "AdminRole" (
    "id" TEXT NOT NULL,
    "key" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "permissions" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "isSystem" BOOLEAN NOT NULL DEFAULT false,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AdminRole_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "AdminRoleAssignment" (
    "userId" TEXT NOT NULL,
    "roleId" TEXT NOT NULL,
    "grantedById" TEXT,
    "grantedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AdminRoleAssignment_pkey" PRIMARY KEY ("userId","roleId")
);

-- CreateTable
CREATE TABLE "AdminAuditEvent" (
    "id" TEXT NOT NULL,
    "seq" BIGINT NOT NULL DEFAULT 0,
    "at" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "actorType" "AdminActorType" NOT NULL DEFAULT 'ADMIN',
    "actorUserId" TEXT,
    "actorRoleKeys" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "ip" TEXT,
    "userAgent" TEXT,
    "action" TEXT NOT NULL,
    "targetType" TEXT,
    "targetId" TEXT,
    "targetUserId" TEXT,
    "reason" TEXT,
    "metadata" JSONB,
    "legacyLogId" TEXT,
    "prevHash" TEXT,
    "hash" TEXT NOT NULL DEFAULT '',

    CONSTRAINT "AdminAuditEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "AdminRole_key_key" ON "AdminRole"("key");

-- CreateIndex
CREATE INDEX "AdminRoleAssignment_roleId_idx" ON "AdminRoleAssignment"("roleId");

-- CreateIndex
CREATE UNIQUE INDEX "AdminAuditEvent_seq_key" ON "AdminAuditEvent"("seq");

-- CreateIndex
CREATE UNIQUE INDEX "AdminAuditEvent_legacyLogId_key" ON "AdminAuditEvent"("legacyLogId");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_at_idx" ON "AdminAuditEvent"("at");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_actorUserId_at_idx" ON "AdminAuditEvent"("actorUserId", "at");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_action_at_idx" ON "AdminAuditEvent"("action", "at");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_targetUserId_at_idx" ON "AdminAuditEvent"("targetUserId", "at");

-- CreateIndex
CREATE INDEX "AdminAuditEvent_targetType_targetId_idx" ON "AdminAuditEvent"("targetType", "targetId");

-- AddForeignKey
ALTER TABLE "AdminRoleAssignment" ADD CONSTRAINT "AdminRoleAssignment_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE RESTRICT ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AdminRoleAssignment" ADD CONSTRAINT "AdminRoleAssignment_roleId_fkey" FOREIGN KEY ("roleId") REFERENCES "AdminRole"("id") ON DELETE RESTRICT ON UPDATE CASCADE;


-- The nine starting roles (plan C3). Must list the same keys as
-- ADMIN_ROLE_SEEDS in src/features/admin/access/admin-permissions.ts
INSERT INTO "AdminRole" ("id", "key", "name", "description", "permissions", "isSystem", "createdAt", "updatedAt")
VALUES
  (gen_random_uuid()::text, 'owner', 'المالك', 'كل الصلاحيات، ومنها إسناد الأدوار',
   ARRAY['dashboard.view', 'growth.analytics.view', 'users.view', 'users.create', 'users.suspend', 'users.delete', 'users.export', 'users.notify', 'users.reset_password', 'users.notes', 'verifications.view', 'verifications.decide', 'reports.view', 'reports.resolve', 'reports.enforce', 'listings.moderate', 'content.moderate', 'billing.view', 'billing.change_plan', 'billing.coupons', 'plans.view', 'plans.edit', 'discounts.view', 'discounts.edit', 'flags.view', 'flags.edit', 'audit.view', 'team.view', 'team.manage']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'admin', 'مدير عام', 'يدير المنصة كلها، دون الفريق والأدوار',
   ARRAY['dashboard.view', 'growth.analytics.view', 'users.view', 'users.create', 'users.suspend', 'users.delete', 'users.export', 'users.notify', 'users.reset_password', 'users.notes', 'verifications.view', 'verifications.decide', 'reports.view', 'reports.resolve', 'reports.enforce', 'listings.moderate', 'content.moderate', 'billing.view', 'billing.change_plan', 'billing.coupons', 'plans.view', 'plans.edit', 'discounts.view', 'discounts.edit', 'flags.view', 'flags.edit', 'audit.view']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'moderator', 'مشرف المحتوى', 'البلاغات والإعلانات والمحتوى، وإيقاف الحسابات',
   ARRAY['users.view', 'users.suspend', 'reports.view', 'reports.resolve', 'reports.enforce', 'listings.moderate', 'content.moderate']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'verification', 'مراجع التوثيق', 'طلبات توثيق الشركات والمكاتب',
   ARRAY['users.view', 'verifications.view', 'verifications.decide']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'finance', 'المالية', 'الاشتراكات والفواتير والباقات وأكواد الخصم',
   ARRAY['dashboard.view', 'users.view', 'billing.view', 'billing.change_plan', 'billing.coupons', 'plans.view', 'plans.edit', 'discounts.view', 'discounts.edit']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'support', 'الدعم', 'مساعدة المستخدمين: عرض الحسابات والملاحظات وكلمة المرور',
   ARRAY['users.view', 'users.notes', 'users.reset_password']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'analyst', 'محلل', 'الأرقام فقط، دون إجراءات أو تصدير',
   ARRAY['dashboard.view', 'growth.analytics.view']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'view_only', 'مشاهدة فقط', 'يرى كل الصفحات دون أي إجراء أو تصدير',
   ARRAY['dashboard.view', 'growth.analytics.view', 'users.view', 'verifications.view', 'reports.view', 'billing.view', 'plans.view', 'discounts.view', 'flags.view', 'audit.view', 'team.view']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP),
  (gen_random_uuid()::text, 'team_admin', 'مسؤول الفريق', 'يرى الفريق وسجل العمليات، دون بيانات المنصة',
   ARRAY['team.view', 'audit.view']::TEXT[], true, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)

ON CONFLICT ("key") DO NOTHING;

-- Every current admin is an Owner: their access is exactly what it was
INSERT INTO "AdminRoleAssignment" ("userId", "roleId", "grantedById", "grantedAt")
SELECT u."id", r."id", NULL, CURRENT_TIMESTAMP
FROM "User" u
JOIN "AdminRole" r ON r."key" = 'owner'
WHERE u."isAdmin" = true
ON CONFLICT DO NOTHING;

-- ── The audit log's chain ────────────────────────────────────────────────
-- Position in the chain. Taken by the insert trigger while it holds the
-- lock, so seq order is the order rows joined the chain.
CREATE SEQUENCE "AdminAuditEvent_chain_seq" AS BIGINT START 1;

-- A row's hash: SHA-256 over every column but the hash itself, prevHash
-- included. jsonb text is canonical (keys sorted, fixed spacing), and the
-- time is formatted explicitly, so the result never depends on the
-- session's time zone or settings.
CREATE FUNCTION admin_audit_event_hash(e "AdminAuditEvent") RETURNS TEXT
LANGUAGE sql STABLE AS $$
  SELECT encode(sha256(convert_to(jsonb_build_array(
    e."id",
    e."seq",
    to_char(e."at", 'YYYY-MM-DD"T"HH24:MI:SS.MS'),
    e."actorType"::TEXT,
    e."actorUserId",
    e."actorRoleKeys",
    e."ip",
    e."userAgent",
    e."action",
    e."targetType",
    e."targetId",
    e."targetUserId",
    e."reason",
    e."metadata",
    e."legacyLogId",
    e."prevHash"
  )::TEXT, 'UTF8')), 'hex')
$$;

-- On INSERT: one writer at a time until its transaction ends (so the chain
-- never forks), then seq, the server's time (UTC), the previous row's hash
-- and this row's hash. Whatever the caller sent for these is replaced. The
-- copy of AdminActionLog below keeps each row's original time.
CREATE FUNCTION admin_audit_event_chain() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  PERFORM pg_advisory_xact_lock(7340291, 1);
  NEW."seq" := nextval('"AdminAuditEvent_chain_seq"');
  IF current_setting('buyootna.audit_backfill', true) IS DISTINCT FROM 'on' THEN
    NEW."at" := clock_timestamp() AT TIME ZONE 'UTC';
  END IF;
  NEW."at" := date_trunc('milliseconds', NEW."at");
  SELECT e."hash" INTO NEW."prevHash"
  FROM "AdminAuditEvent" e
  ORDER BY e."seq" DESC
  LIMIT 1;
  NEW."hash" := admin_audit_event_hash(NEW);
  RETURN NEW;
END
$$;

-- Append-only: no UPDATE, DELETE or TRUNCATE, for anyone.
CREATE FUNCTION admin_audit_event_refuse_change() RETURNS TRIGGER
LANGUAGE plpgsql AS $$
BEGIN
  RAISE EXCEPTION 'AdminAuditEvent is append-only: % is not allowed', TG_OP
    USING ERRCODE = 'insufficient_privilege';
END
$$;

CREATE TRIGGER admin_audit_event_chain
BEFORE INSERT ON "AdminAuditEvent"
FOR EACH ROW EXECUTE FUNCTION admin_audit_event_chain();

CREATE TRIGGER admin_audit_event_no_update_delete
BEFORE UPDATE OR DELETE ON "AdminAuditEvent"
FOR EACH ROW EXECUTE FUNCTION admin_audit_event_refuse_change();

CREATE TRIGGER admin_audit_event_no_truncate
BEFORE TRUNCATE ON "AdminAuditEvent"
FOR EACH STATEMENT EXECUTE FUNCTION admin_audit_event_refuse_change();

-- Checks the whole chain: each row's hash recomputed, and each prevHash
-- equal to the previous row's hash (a deleted or changed row breaks it).
-- Returns how many rows were checked and the first broken one, if any.
CREATE FUNCTION admin_audit_verify()
RETURNS TABLE ("checked" BIGINT, "firstBrokenSeq" BIGINT, "problem" TEXT)
LANGUAGE sql STABLE AS $$
  WITH chain AS (
    SELECT
      e."seq",
      e."hash",
      e."prevHash",
      lag(e."hash") OVER (ORDER BY e."seq") AS "expectedPrev",
      admin_audit_event_hash(e) AS "recomputed"
    FROM "AdminAuditEvent" e
  ),
  broken AS (
    SELECT
      c."seq",
      CASE WHEN c."hash" <> c."recomputed" THEN 'hash' ELSE 'link' END AS "problem"
    FROM chain c
    WHERE c."hash" <> c."recomputed"
       OR c."prevHash" IS DISTINCT FROM c."expectedPrev"
    ORDER BY c."seq"
    LIMIT 1
  )
  SELECT
    (SELECT count(*) FROM chain),
    (SELECT b."seq" FROM broken b),
    (SELECT b."problem" FROM broken b)
$$;

-- ── Keep the old log readable in the new one ─────────────────────────────
-- Every AdminActionLog row, oldest first, with its original time. The old
-- rows stay where they are; legacyLogId points back to each.
SELECT set_config('buyootna.audit_backfill', 'on', false);

INSERT INTO "AdminAuditEvent" (
  "id", "at", "actorType", "actorUserId", "action", "targetType",
  "targetId", "targetUserId", "metadata", "legacyLogId"
)
SELECT
  gen_random_uuid()::TEXT, l."createdAt", l."actorType", l."actorAdminId",
  l."action"::TEXT, l."targetType", l."targetId", l."targetUserId",
  l."metadata", l."id"
FROM "AdminActionLog" l
ORDER BY l."createdAt", l."id";

SELECT set_config('buyootna.audit_backfill', 'off', false);

-- The Owner seed above, as the new log's first entry of its own
INSERT INTO "AdminAuditEvent" ("id", "actorType", "action", "targetType", "metadata")
SELECT
  gen_random_uuid()::TEXT, 'SYSTEM', 'ADMIN_ROLES_SEEDED', 'ADMIN_ROLE',
  jsonb_build_object(
    'roles', (SELECT count(*) FROM "AdminRole"),
    'ownersAssigned', (
      SELECT count(*) FROM "AdminRoleAssignment" a
      JOIN "AdminRole" r ON r."id" = a."roleId"
      WHERE r."key" = 'owner'
    ),
    'note', 'Every admin at migration time made Owner (provisional, decision D2)'
  );
