-- AlterTable
ALTER TABLE "PropertyDeletionLog" ADD COLUMN     "deletedByAdminId" TEXT,
ADD COLUMN     "snapshot" JSONB;

-- CreateIndex
CREATE INDEX "PropertyDeletionLog_identityId_idx" ON "PropertyDeletionLog"("identityId");
