-- An office's address map pin, as a company has: its profile's address opens
-- the map at this point. Null until the office picks its address again.
ALTER TABLE "OfficeIdentityData" ADD COLUMN "latitude" DOUBLE PRECISION,
ADD COLUMN "longitude" DOUBLE PRECISION;
