-- Feature flags (additive only)

-- AlterEnum
ALTER TYPE "AdminActionType" ADD VALUE 'FEATURE_FLAG_UPDATED';

-- CreateEnum
CREATE TYPE "FeatureFlagState" AS ENUM ('OFF', 'TESTERS', 'PERCENT', 'ON');

-- CreateTable
CREATE TABLE "FeatureFlag" (
    "key" TEXT NOT NULL,
    "description" TEXT NOT NULL DEFAULT '',
    "state" "FeatureFlagState" NOT NULL DEFAULT 'OFF',
    "percent" INTEGER NOT NULL DEFAULT 0,
    "testerUserIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "FeatureFlag_pkey" PRIMARY KEY ("key")
);
