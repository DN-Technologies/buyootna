-- Product events (super-admin plan P2-1). New tables only.
--
-- "AnalyticsEvent" is partitioned by month on "day" (Postgres native
-- partitioning; the primary key includes the partition key). Prisma sees
-- only the parent table. AnalyticsPartitionsService makes each month's
-- partition ahead of time and drops those older than 13 months (the
-- retention); the DEFAULT partition only catches a day no partition covers
-- yet, so nothing is ever lost.

-- CreateTable
CREATE TABLE "AnalyticsEvent" (
    "eventId" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "name" TEXT NOT NULL,
    "occurredAt" TIMESTAMP(3) NOT NULL,
    "receivedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "anonId" TEXT NOT NULL,
    "userId" TEXT,
    "identityId" TEXT,
    "identityType" "IdentityType",
    "sessionId" TEXT,
    "platform" TEXT,
    "appVersion" TEXT,
    "runtime" TEXT,
    "props" JSONB NOT NULL DEFAULT '{}',

    CONSTRAINT "AnalyticsEvent_pkey" PRIMARY KEY ("eventId","day")
) PARTITION BY RANGE ("day");

-- CreateTable
CREATE TABLE "AnonLink" (
    "anonId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "linkedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "AnonLink_pkey" PRIMARY KEY ("anonId")
);

-- CreateIndex
CREATE INDEX "AnalyticsEvent_day_name_idx" ON "AnalyticsEvent"("day", "name");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_identityId_day_idx" ON "AnalyticsEvent"("identityId", "day");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_userId_day_idx" ON "AnalyticsEvent"("userId", "day");

-- CreateIndex
CREATE INDEX "AnalyticsEvent_anonId_idx" ON "AnalyticsEvent"("anonId");

-- CreateIndex
CREATE INDEX "AnonLink_userId_idx" ON "AnonLink"("userId");

-- AddForeignKey
ALTER TABLE "AnalyticsEvent" ADD CONSTRAINT "AnalyticsEvent_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "AnonLink" ADD CONSTRAINT "AnonLink_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- The first months; later ones are made by AnalyticsPartitionsService
CREATE TABLE "AnalyticsEvent_default" PARTITION OF "AnalyticsEvent" DEFAULT;
CREATE TABLE "AnalyticsEvent_p2026_12" PARTITION OF "AnalyticsEvent" FOR VALUES FROM ('2026-12-01') TO ('2027-01-01');
CREATE TABLE "AnalyticsEvent_p2027_01" PARTITION OF "AnalyticsEvent" FOR VALUES FROM ('2027-01-01') TO ('2027-02-01');
CREATE TABLE "AnalyticsEvent_p2027_02" PARTITION OF "AnalyticsEvent" FOR VALUES FROM ('2027-02-01') TO ('2027-03-01');
