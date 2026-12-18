-- Business Stories A2 «شرائح ذكية». Additive; nothing writes to it while the
-- `business-stories` flag is off.
-- CreateTable
CREATE TABLE "AudienceSegment" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "rules" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "AudienceSegment_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AudienceSegment_businessIdentityId_idx" ON "AudienceSegment"("businessIdentityId");

-- CreateIndex
CREATE UNIQUE INDEX "AudienceSegment_businessIdentityId_name_key" ON "AudienceSegment"("businessIdentityId", "name");

-- AddForeignKey
ALTER TABLE "AudienceSegment" ADD CONSTRAINT "AudienceSegment_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

