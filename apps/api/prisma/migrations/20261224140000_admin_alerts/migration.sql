-- «التنبيهات», the admin Alert Centre (super-admin plan P2-6). New tables only.
-- CreateTable
CREATE TABLE "AdminAlertRule" (
    "key" TEXT NOT NULL,
    "enabled" BOOLEAN NOT NULL DEFAULT true,
    "threshold" DOUBLE PRECISION,
    "updatedAt" TIMESTAMP(3) NOT NULL,
    "updatedById" TEXT,

    CONSTRAINT "AdminAlertRule_pkey" PRIMARY KEY ("key")
);

-- CreateTable
CREATE TABLE "AdminAlertEvent" (
    "id" TEXT NOT NULL,
    "ruleKey" TEXT NOT NULL,
    "subject" TEXT NOT NULL DEFAULT '',
    "firedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "lastSeenAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "resolvedAt" TIMESTAMP(3),
    "value" DOUBLE PRECISION,
    "detail" JSONB,
    "notifiedAt" TIMESTAMP(3),
    "ackById" TEXT,
    "ackAt" TIMESTAMP(3),

    CONSTRAINT "AdminAlertEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminAlertEvent_ruleKey_subject_resolvedAt_idx" ON "AdminAlertEvent"("ruleKey", "subject", "resolvedAt");

-- CreateIndex
CREATE INDEX "AdminAlertEvent_firedAt_idx" ON "AdminAlertEvent"("firedAt");

-- CreateIndex
CREATE INDEX "AdminAlertEvent_resolvedAt_idx" ON "AdminAlertEvent"("resolvedAt");
