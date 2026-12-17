-- Business Stories B6 «تم البيع / تم التأجير». Additive; nothing writes to it
-- while the `business-stories` flag is off.
ALTER TYPE "NotificationType" ADD VALUE 'STORY_LISTING_CLOSED';

CREATE TYPE "ListingCloseReason" AS ENUM ('SOLD', 'RENTED', 'EXCHANGED', 'OTHER');

CREATE TABLE "ListingClosing" (
    "propertyId" TEXT NOT NULL,
    "reason" "ListingCloseReason" NOT NULL,
    "closedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingClosing_pkey" PRIMARY KEY ("propertyId")
);

ALTER TABLE "ListingClosing" ADD CONSTRAINT "ListingClosing_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;
