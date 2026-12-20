-- «مزود خدمة فردي» (individual service providers), plan individual-providers.
-- Additive only: a new identity type, two new tables and the flag row, OFF.
-- Nothing existing changes, and no row is written except the flag.
-- CreateEnum
CREATE TYPE "ProviderStatus" AS ENUM ('DRAFT', 'PENDING', 'CHANGES_REQUESTED', 'APPROVED', 'REJECTED');

-- AlterEnum
ALTER TYPE "IdentityType" ADD VALUE 'PROVIDER';

-- CreateTable
CREATE TABLE "ProviderIdentityData" (
    "id" TEXT NOT NULL,
    "identityId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "avatarUrl" TEXT,
    "dateOfBirth" TIMESTAMP(3),
    "mainTrade" TEXT NOT NULL,
    "trades" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "services" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "serviceAreas" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "experienceYears" INTEGER,
    "bio" TEXT,
    "workingHours" JSONB,
    "acceptingRequests" BOOLEAN NOT NULL DEFAULT true,
    "portfolio" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "certificates" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "status" "ProviderStatus" NOT NULL DEFAULT 'DRAFT',
    "reviewIssues" JSONB,
    "submittedAt" TIMESTAMP(3),
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "approvedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderIdentityData_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ProviderIdentityCheck" (
    "id" TEXT NOT NULL,
    "identityId" TEXT NOT NULL,
    "civilIdNumber" TEXT NOT NULL,
    "civilIdExpiry" TIMESTAMP(3),
    "frontKey" TEXT,
    "backKey" TEXT,
    "selfieKey" TEXT,
    "declarationAt" TIMESTAMP(3) NOT NULL,
    "status" "ProviderStatus" NOT NULL DEFAULT 'PENDING',
    "issues" JSONB,
    "submittedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "reviewedAt" TIMESTAMP(3),
    "reviewedById" TEXT,
    "imagesDeletedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ProviderIdentityCheck_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE UNIQUE INDEX "ProviderIdentityData_identityId_key" ON "ProviderIdentityData"("identityId");

-- CreateIndex
CREATE INDEX "ProviderIdentityData_status_idx" ON "ProviderIdentityData"("status");

-- CreateIndex
CREATE INDEX "ProviderIdentityData_mainTrade_idx" ON "ProviderIdentityData"("mainTrade");

-- CreateIndex
CREATE INDEX "ProviderIdentityCheck_identityId_createdAt_idx" ON "ProviderIdentityCheck"("identityId", "createdAt");

-- CreateIndex
CREATE INDEX "ProviderIdentityCheck_status_idx" ON "ProviderIdentityCheck"("status");

-- CreateIndex
CREATE INDEX "ProviderIdentityCheck_civilIdNumber_idx" ON "ProviderIdentityCheck"("civilIdNumber");

-- AddForeignKey
ALTER TABLE "ProviderIdentityData" ADD CONSTRAINT "ProviderIdentityData_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ProviderIdentityCheck" ADD CONSTRAINT "ProviderIdentityCheck_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- The `individual-providers` feature flag, OFF. TESTERS on the dev server
-- for Buyootna Beta, OFF in production until the owner asks.
INSERT INTO "FeatureFlag" ("key", "description", "state", "percent", "testerUserIds", "updatedAt")
VALUES ('individual-providers', '«مزود خدمة فردي»: individual service providers (sign-up, ID check, directory)', 'OFF', 0, ARRAY[]::TEXT[], CURRENT_TIMESTAMP)
ON CONFLICT ("key") DO NOTHING;
