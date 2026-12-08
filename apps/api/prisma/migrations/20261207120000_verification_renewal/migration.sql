-- «تحديث البيانات»: a verified company/office renews its licence before it
-- expires. Requests get a kind (NEW / RENEWAL); the licence expiry is kept
-- as a date beside its display text, and the 30-day reminder is sent once.
CREATE TYPE "VerificationKind" AS ENUM ('NEW', 'RENEWAL');

ALTER TABLE "CompanyVerificationRequest"
  ADD COLUMN "kind" "VerificationKind" NOT NULL DEFAULT 'NEW',
  ADD COLUMN "licenseExpiresAt" TIMESTAMP(3);

ALTER TABLE "CompanyIdentityData"
  ADD COLUMN "licenseExpiresAt" TIMESTAMP(3),
  ADD COLUMN "licenseRenewalNotifiedAt" TIMESTAMP(3);

ALTER TABLE "OfficeIdentityData"
  ADD COLUMN "licenseExpiresAt" TIMESTAMP(3),
  ADD COLUMN "licenseRenewalNotifiedAt" TIMESTAMP(3);

ALTER TYPE "NotificationType" ADD VALUE 'IDENTITY_LICENSE_EXPIRING';

-- Backfill: the app has always written the expiry as "15 ابريل 2027" (day,
-- Arabic month name, year). Anything else stays NULL and gets no reminder.
CREATE FUNCTION pg_temp.license_expiry_date(t TEXT) RETURNS TIMESTAMP(3) AS $$
DECLARE
  m TEXT[];
  month INT;
BEGIN
  m := regexp_match(btrim(coalesce(t, '')), '^(\d{1,2})\s+(\S+)\s+(\d{4})$');
  IF m IS NULL THEN RETURN NULL; END IF;
  month := CASE m[2]
    WHEN 'يناير' THEN 1 WHEN 'فبراير' THEN 2 WHEN 'مارس' THEN 3
    WHEN 'ابريل' THEN 4 WHEN 'أبريل' THEN 4 WHEN 'إبريل' THEN 4
    WHEN 'مايو' THEN 5 WHEN 'يونيو' THEN 6 WHEN 'يوليو' THEN 7
    WHEN 'أغسطس' THEN 8 WHEN 'اغسطس' THEN 8 WHEN 'سبتمبر' THEN 9
    WHEN 'أكتوبر' THEN 10 WHEN 'اكتوبر' THEN 10 WHEN 'نوفمبر' THEN 11
    WHEN 'ديسمبر' THEN 12
  END;
  IF month IS NULL THEN RETURN NULL; END IF;
  RETURN make_timestamp(m[3]::INT, month, m[1]::INT, 0, 0, 0);
EXCEPTION WHEN OTHERS THEN
  -- e.g. "31 فبراير 2027"
  RETURN NULL;
END;
$$ LANGUAGE plpgsql;

UPDATE "CompanyIdentityData"
  SET "licenseExpiresAt" = pg_temp.license_expiry_date("licenseExpiry")
  WHERE "licenseExpiry" IS NOT NULL;
UPDATE "OfficeIdentityData"
  SET "licenseExpiresAt" = pg_temp.license_expiry_date("licenseExpiry")
  WHERE "licenseExpiry" IS NOT NULL;
UPDATE "CompanyVerificationRequest"
  SET "licenseExpiresAt" = pg_temp.license_expiry_date("licenseExpiry")
  WHERE "licenseExpiry" IS NOT NULL;
