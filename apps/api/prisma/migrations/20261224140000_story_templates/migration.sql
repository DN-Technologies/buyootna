-- Business Stories F4 (templates): a nullable overlay on Story and a
-- business's own templates. Additive: no existing row changes.
-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "overlay" JSONB;

-- CreateTable
CREATE TABLE "StoryTemplate" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "overlay" JSONB NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "StoryTemplate_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "StoryTemplate_businessIdentityId_createdAt_idx" ON "StoryTemplate"("businessIdentityId", "createdAt");

-- AddForeignKey
ALTER TABLE "StoryTemplate" ADD CONSTRAINT "StoryTemplate_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

