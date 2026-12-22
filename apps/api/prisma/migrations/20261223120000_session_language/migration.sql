-- The app language of each signed-in device ('ar' / 'en'), from
-- X-App-Language, so its pushes are sent in that language. Nullable and
-- additive: existing sessions read as Arabic.
ALTER TABLE "Session" ADD COLUMN "language" TEXT;
