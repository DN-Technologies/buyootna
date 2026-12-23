-- «صحة النظام» (super-admin plan P1-6): job runs and per-minute request
-- metrics. New tables only; nothing existing changes.
-- CreateEnum
CREATE TYPE "JobRunStatus" AS ENUM ('RUNNING', 'OK', 'FAILED');

-- CreateTable
CREATE TABLE "JobRun" (
    "id" TEXT NOT NULL,
    "job" TEXT NOT NULL,
    "startedAt" TIMESTAMP(3) NOT NULL,
    "finishedAt" TIMESTAMP(3),
    "durationMs" INTEGER,
    "status" "JobRunStatus" NOT NULL DEFAULT 'RUNNING',
    "rowsAffected" INTEGER,
    "error" TEXT,

    CONSTRAINT "JobRun_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "RequestMetricMinute" (
    "minute" TIMESTAMP(3) NOT NULL,
    "route" TEXT NOT NULL,
    "requests" INTEGER NOT NULL,
    "errors4xx" INTEGER NOT NULL,
    "errors5xx" INTEGER NOT NULL,
    "p50Ms" INTEGER,
    "p95Ms" INTEGER,

    CONSTRAINT "RequestMetricMinute_pkey" PRIMARY KEY ("minute","route")
);

-- CreateIndex
CREATE INDEX "JobRun_job_startedAt_idx" ON "JobRun"("job", "startedAt");

-- CreateIndex
CREATE INDEX "JobRun_startedAt_idx" ON "JobRun"("startedAt");

-- CreateIndex
CREATE INDEX "RequestMetricMinute_minute_idx" ON "RequestMetricMinute"("minute");

