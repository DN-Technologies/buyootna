-- An office is verified like a company (owner): it signs up without a licence
-- and is live at once; the licence comes with «طلب التوثيق» for «موثق»

-- AlterTable
ALTER TABLE "OfficeIdentityData" ALTER COLUMN "licenseNumber" DROP NOT NULL;

-- Offices waiting for approval: the licence they gave at sign-up becomes a
-- pending «طلب التوثيق» (when its image is on file), so the admin still
-- reviews it from the same queue
INSERT INTO "CompanyVerificationRequest" (
    "id", "identityId", "status", "licenseActivity", "licenseNumber",
    "licenseExpiry", "licenseFileUrl", "submittedAt", "createdAt", "updatedAt"
)
SELECT
    gen_random_uuid()::text, o."identityId", 'PENDING', o."licenseActivity",
    o."licenseNumber", o."licenseExpiry", o."licenseFileUrl",
    o."createdAt", CURRENT_TIMESTAMP, CURRENT_TIMESTAMP
FROM "OfficeIdentityData" o
WHERE o."status" = 'PENDING'
  AND o."licenseNumber" IS NOT NULL
  AND o."licenseFileUrl" IS NOT NULL
  AND NOT EXISTS (
      SELECT 1 FROM "CompanyVerificationRequest" r
      WHERE r."identityId" = o."identityId"
  );

-- ...and the offices are live, unverified until that request is approved
UPDATE "OfficeIdentityData"
SET "status" = 'APPROVED', "updatedAt" = CURRENT_TIMESTAMP
WHERE "status" = 'PENDING';
