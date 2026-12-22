-- A plan's name in English, set by an admin. Additive: null means the app
-- is served the Arabic name (or its src/i18n English).
ALTER TABLE "Plan" ADD COLUMN "nameEn" TEXT;
