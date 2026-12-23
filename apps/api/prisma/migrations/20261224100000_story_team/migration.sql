-- Business Stories F1 (team): new enums and tables, two nullable Story
-- columns and a notification type. Additive: no existing row changes.
-- CreateEnum
CREATE TYPE "BusinessRole" AS ENUM ('MANAGER', 'EDITOR');

-- CreateEnum
CREATE TYPE "MemberStatus" AS ENUM ('INVITED', 'ACTIVE', 'REMOVED');

-- AlterEnum
ALTER TYPE "NotificationType" ADD VALUE 'TEAM_INVITE';

-- AlterTable
ALTER TABLE "Story" ADD COLUMN     "createdByUserId" TEXT,
ADD COLUMN     "publishedByUserId" TEXT;

-- CreateTable
CREATE TABLE "BusinessMember" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "role" "BusinessRole" NOT NULL,
    "status" "MemberStatus" NOT NULL DEFAULT 'INVITED',
    "invitedPhone" TEXT NOT NULL,
    "invitedByUserId" TEXT NOT NULL,
    "joinedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "BusinessMember_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "BusinessMemberEvent" (
    "id" TEXT NOT NULL,
    "memberId" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "actorUserId" TEXT NOT NULL,
    "action" TEXT NOT NULL,
    "role" "BusinessRole",
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "BusinessMemberEvent_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "BusinessMember_userId_status_idx" ON "BusinessMember"("userId", "status");

-- CreateIndex
CREATE UNIQUE INDEX "BusinessMember_businessIdentityId_userId_key" ON "BusinessMember"("businessIdentityId", "userId");

-- CreateIndex
CREATE INDEX "BusinessMemberEvent_businessIdentityId_createdAt_idx" ON "BusinessMemberEvent"("businessIdentityId", "createdAt");

-- CreateIndex
CREATE INDEX "Story_identityId_createdByUserId_status_idx" ON "Story"("identityId", "createdByUserId", "status");

-- AddForeignKey
ALTER TABLE "BusinessMember" ADD CONSTRAINT "BusinessMember_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessMember" ADD CONSTRAINT "BusinessMember_userId_fkey" FOREIGN KEY ("userId") REFERENCES "User"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "BusinessMemberEvent" ADD CONSTRAINT "BusinessMemberEvent_memberId_fkey" FOREIGN KEY ("memberId") REFERENCES "BusinessMember"("id") ON DELETE CASCADE ON UPDATE CASCADE;

