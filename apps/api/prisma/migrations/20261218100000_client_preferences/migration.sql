-- Business Stories D1 «التفضيلات». Additive; nothing writes to it while the
-- `business-stories` flag is off.
-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'PREFERENCES_SHARED';

-- CreateTable
CREATE TABLE "ClientPreference" (
    "clientId" TEXT NOT NULL,
    "intent" "ListingType",
    "categories" "PropertyCategory"[] DEFAULT ARRAY[]::"PropertyCategory"[],
    "governorateIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "areaIds" TEXT[] DEFAULT ARRAY[]::TEXT[],
    "budgetMin" DOUBLE PRECISION,
    "budgetMax" DOUBLE PRECISION,
    "bedsMin" INTEGER,
    "notes" VARCHAR(300),
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientPreference_pkey" PRIMARY KEY ("clientId")
);

-- CreateTable
CREATE TABLE "PreferenceShare" (
    "customerIdentityId" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "sharedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "revokedAt" TIMESTAMP(3),
    "dismissedAt" TIMESTAMP(3),

    CONSTRAINT "PreferenceShare_pkey" PRIMARY KEY ("customerIdentityId","businessIdentityId")
);

-- CreateIndex
CREATE INDEX "PreferenceShare_businessIdentityId_idx" ON "PreferenceShare"("businessIdentityId");

-- AddForeignKey
ALTER TABLE "ClientPreference" ADD CONSTRAINT "ClientPreference_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "CompanyClient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreferenceShare" ADD CONSTRAINT "PreferenceShare_customerIdentityId_fkey" FOREIGN KEY ("customerIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "PreferenceShare" ADD CONSTRAINT "PreferenceShare_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

