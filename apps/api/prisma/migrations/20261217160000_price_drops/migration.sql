-- Business Stories B5 «تخفيض السعر». Additive; nothing writes to either while
-- the `business-stories` flag is off.
CREATE TABLE "ListingPriceChange" (
    "id" TEXT NOT NULL,
    "propertyId" TEXT NOT NULL,
    "oldPrice" DOUBLE PRECISION NOT NULL,
    "newPrice" DOUBLE PRECISION NOT NULL,
    "changedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ListingPriceChange_pkey" PRIMARY KEY ("id")
);

CREATE TABLE "StoryPriceDrop" (
    "storyId" TEXT NOT NULL,
    "oldPrice" DOUBLE PRECISION NOT NULL,
    "newPrice" DOUBLE PRECISION NOT NULL,

    CONSTRAINT "StoryPriceDrop_pkey" PRIMARY KEY ("storyId")
);

CREATE INDEX "ListingPriceChange_propertyId_changedAt_idx" ON "ListingPriceChange"("propertyId", "changedAt");

ALTER TABLE "ListingPriceChange" ADD CONSTRAINT "ListingPriceChange_propertyId_fkey" FOREIGN KEY ("propertyId") REFERENCES "Property"("id") ON DELETE CASCADE ON UPDATE CASCADE;

ALTER TABLE "StoryPriceDrop" ADD CONSTRAINT "StoryPriceDrop_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;
