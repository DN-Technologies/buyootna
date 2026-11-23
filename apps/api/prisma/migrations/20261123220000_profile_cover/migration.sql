-- A company's or office's profile cover (3:1 image behind the logo).
-- Nullable: without one the profile keeps its navy band.
ALTER TABLE "CompanyIdentityData" ADD COLUMN "coverUrl" TEXT;
ALTER TABLE "OfficeIdentityData" ADD COLUMN "coverUrl" TEXT;
