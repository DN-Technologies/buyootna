-- Super Admin plan P1-1: nightly rollups for the admin overview. Additive:
-- a new table, nothing else changes.
CREATE TABLE "MetricDaily" (
    "metric" TEXT NOT NULL,
    "day" DATE NOT NULL,
    "dimKey" TEXT NOT NULL DEFAULT '',
    "dimValue" TEXT NOT NULL DEFAULT '',
    "value" DOUBLE PRECISION NOT NULL,
    "computedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "MetricDaily_pkey" PRIMARY KEY ("metric","day","dimKey","dimValue")
);

CREATE INDEX "MetricDaily_day_idx" ON "MetricDaily"("day");
