-- Export jobs (super-admin plan P2-7). A new enum and table only.
-- CreateEnum
CREATE TYPE "AdminExportStatus" AS ENUM ('PENDING', 'RUNNING', 'READY', 'FAILED', 'EXPIRED');

-- CreateTable
CREATE TABLE "AdminExportJob" (
    "id" TEXT NOT NULL,
    "requestedById" TEXT NOT NULL,
    "dataset" TEXT NOT NULL,
    "filters" JSONB NOT NULL,
    "status" "AdminExportStatus" NOT NULL DEFAULT 'PENDING',
    "rowCount" INTEGER,
    "bytes" INTEGER,
    "s3Key" TEXT,
    "error" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "startedAt" TIMESTAMP(3),
    "finishedAt" TIMESTAMP(3),
    "expiresAt" TIMESTAMP(3),
    "downloadCount" INTEGER NOT NULL DEFAULT 0,
    "lastDownloadedAt" TIMESTAMP(3),

    CONSTRAINT "AdminExportJob_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "AdminExportJob_requestedById_createdAt_idx" ON "AdminExportJob"("requestedById", "createdAt");

-- CreateIndex
CREATE INDEX "AdminExportJob_status_createdAt_idx" ON "AdminExportJob"("status", "createdAt");

-- CreateIndex
CREATE INDEX "AdminExportJob_expiresAt_idx" ON "AdminExportJob"("expiresAt");
