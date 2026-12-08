-- Business Stories F-3 / F-4 (C1): story events, leads. Additive only: new
-- enums, a new NotificationType value, new tables and indexes.
-- CreateEnum
CREATE TYPE "StoryEventKind" AS ENUM ('INTERESTED', 'DETAILS_REQUESTED', 'POLL_VOTE', 'QUESTION', 'VIEWING_REQUESTED', 'PROPERTY_OPENED', 'CARD_TAPPED');

-- CreateEnum
CREATE TYPE "LeadStatus" AS ENUM ('VIEWED', 'INTERESTED', 'CONVERSATION', 'VIEWING_REQUESTED', 'QUALIFIED', 'CONVERTED', 'LOST');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'STORY_INTEREST';

-- CreateTable
CREATE TABLE "StoryEvent" (
    "id" TEXT NOT NULL,
    "storyId" TEXT NOT NULL,
    "actorIdentityId" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "kind" "StoryEventKind" NOT NULL,
    "propertyId" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryEvent_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "Lead" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "customerIdentityId" TEXT NOT NULL,
    "propertyId" TEXT,
    "firstStoryId" TEXT,
    "status" "LeadStatus" NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "Lead_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "LeadActivity" (
    "id" TEXT NOT NULL,
    "leadId" TEXT NOT NULL,
    "from" "LeadStatus",
    "to" "LeadStatus" NOT NULL,
    "byUserId" TEXT,
    "sourceEventId" TEXT,
    "note" VARCHAR(500),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "LeadActivity_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoryEvent_storyId_kind_idx" ON "StoryEvent"("storyId", "kind");

-- CreateIndex
CREATE INDEX "StoryEvent_businessIdentityId_createdAt_idx" ON "StoryEvent"("businessIdentityId", "createdAt");

-- CreateIndex
CREATE INDEX "StoryEvent_actorIdentityId_kind_createdAt_idx" ON "StoryEvent"("actorIdentityId", "kind", "createdAt");

-- CreateIndex
CREATE INDEX "Lead_businessIdentityId_status_updatedAt_idx" ON "Lead"("businessIdentityId", "status", "updatedAt");

-- CreateIndex
CREATE INDEX "Lead_customerIdentityId_idx" ON "Lead"("customerIdentityId");

-- CreateIndex
CREATE INDEX "LeadActivity_leadId_createdAt_idx" ON "LeadActivity"("leadId", "createdAt");

-- AddForeignKey
ALTER TABLE "StoryEvent" ADD CONSTRAINT "StoryEvent_storyId_fkey" FOREIGN KEY ("storyId") REFERENCES "Story"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "StoryEvent" ADD CONSTRAINT "StoryEvent_actorIdentityId_fkey" FOREIGN KEY ("actorIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_customerIdentityId_fkey" FOREIGN KEY ("customerIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "Lead" ADD CONSTRAINT "Lead_firstStoryId_fkey" FOREIGN KEY ("firstStoryId") REFERENCES "Story"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "LeadActivity" ADD CONSTRAINT "LeadActivity_leadId_fkey" FOREIGN KEY ("leadId") REFERENCES "Lead"("id") ON DELETE CASCADE ON UPDATE CASCADE;


-- One «مهتم» per (story, person); other kinds may repeat
CREATE UNIQUE INDEX "StoryEvent_interested_once"
  ON "StoryEvent"("storyId", "actorIdentityId")
  WHERE "kind" = 'INTERESTED';

-- One lead per (business, customer, listing), no listing counted as one
CREATE UNIQUE INDEX "Lead_business_customer_property"
  ON "Lead"("businessIdentityId", "customerIdentityId", COALESCE("propertyId", ''));
