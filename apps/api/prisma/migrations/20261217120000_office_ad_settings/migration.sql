-- «ادارة الاعلانات» for offices. Additive: every office keeps today's
-- behaviour (calls and message notifications on).
ALTER TYPE "NotificationType" ADD VALUE 'AD_EXPIRING';

ALTER TABLE "OfficeIdentityData"
  ADD COLUMN "adsAllowCall" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "adsNotifyExpiry" BOOLEAN NOT NULL DEFAULT true,
  ADD COLUMN "notifyNewMessages" BOOLEAN NOT NULL DEFAULT true;
