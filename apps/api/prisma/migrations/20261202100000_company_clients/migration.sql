-- «قائمة العملاء» (owner, Figma 11057-11191): a company's private client
-- book and notes; company invoices can be cancelled, go to an outside client
-- by email / SMS through a private link, and SMS is limited per plan.
-- Additive only.


-- CreateEnum
CREATE TYPE "CompanyClientStatus" AS ENUM ('ACTIVE', 'FEATURED', 'EXTERNAL');

-- AlterTable
ALTER TABLE "CompanyPlan" ADD COLUMN     "smsInvoiceAllowance" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "CompanySubscription" ADD COLUMN     "smsUsed" INTEGER NOT NULL DEFAULT 0;

-- AlterTable
ALTER TABLE "CompanyInvoice" ADD COLUMN     "cancelledAt" TIMESTAMP(3),
ADD COLUMN     "clientEmail" TEXT,
ADD COLUMN     "clientPhone" TEXT,
ADD COLUMN     "companyClientId" TEXT,
ADD COLUMN     "publicToken" TEXT,
ADD COLUMN     "sendErrors" JSONB,
ADD COLUMN     "sentVia" TEXT[] DEFAULT ARRAY[]::TEXT[];

-- CreateTable
CREATE TABLE "CompanyClient" (
    "id" TEXT NOT NULL,
    "companyIdentityId" TEXT NOT NULL,
    "clientIdentityId" TEXT,
    "name" TEXT NOT NULL,
    "phone" TEXT,
    "email" TEXT,
    "internalName" TEXT,
    "color" TEXT,
    "status" "CompanyClientStatus" NOT NULL DEFAULT 'ACTIVE',
    "pinnedAt" TIMESTAMP(3),
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyClient_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "CompanyClientNote" (
    "id" TEXT NOT NULL,
    "companyClientId" TEXT NOT NULL,
    "requestId" TEXT,
    "title" TEXT NOT NULL,
    "body" TEXT NOT NULL,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "CompanyClientNote_pkey" PRIMARY KEY ("id")
);

-- CreateIndex
CREATE INDEX "CompanyClient_companyIdentityId_idx" ON "CompanyClient"("companyIdentityId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyClient_companyIdentityId_clientIdentityId_key" ON "CompanyClient"("companyIdentityId", "clientIdentityId");

-- CreateIndex
CREATE INDEX "CompanyClientNote_companyClientId_idx" ON "CompanyClientNote"("companyClientId");

-- CreateIndex
CREATE UNIQUE INDEX "CompanyInvoice_publicToken_key" ON "CompanyInvoice"("publicToken");

-- CreateIndex
CREATE INDEX "CompanyInvoice_companyClientId_idx" ON "CompanyInvoice"("companyClientId");

-- AddForeignKey
ALTER TABLE "CompanyClient" ADD CONSTRAINT "CompanyClient_companyIdentityId_fkey" FOREIGN KEY ("companyIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyClient" ADD CONSTRAINT "CompanyClient_clientIdentityId_fkey" FOREIGN KEY ("clientIdentityId") REFERENCES "Identity"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyClientNote" ADD CONSTRAINT "CompanyClientNote_companyClientId_fkey" FOREIGN KEY ("companyClientId") REFERENCES "CompanyClient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyClientNote" ADD CONSTRAINT "CompanyClientNote_requestId_fkey" FOREIGN KEY ("requestId") REFERENCES "CompanyRequest"("id") ON DELETE SET NULL ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "CompanyInvoice" ADD CONSTRAINT "CompanyInvoice_companyClientId_fkey" FOREIGN KEY ("companyClientId") REFERENCES "CompanyClient"("id") ON DELETE SET NULL ON UPDATE CASCADE;


-- SMS invoices per subscription period (Buyootna pays Twilio; owner's
-- numbers). The trial («TRIAL» subscriptions) has no plan: 0.
UPDATE "CompanyPlan" SET "smsInvoiceAllowance" = 30,  "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = 'quarterly';
UPDATE "CompanyPlan" SET "smsInvoiceAllowance" = 75,  "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = 'half-year';
UPDATE "CompanyPlan" SET "smsInvoiceAllowance" = 180, "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = 'annual';
