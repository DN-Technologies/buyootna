-- Business Stories A3: a company's or office's client lists («القوائم»).
-- Additive only: two new tables and an enum.
-- CreateEnum
CREATE TYPE "ClientListKind" AS ENUM ('VIP', 'INVESTORS', 'READY_TO_BUY', 'RENTAL', 'NEW_LEADS', 'CUSTOM');

-- CreateTable
CREATE TABLE "ClientList" (
    "id" TEXT NOT NULL,
    "businessIdentityId" TEXT NOT NULL,
    "name" VARCHAR(40) NOT NULL,
    "kind" "ClientListKind" NOT NULL DEFAULT 'CUSTOM',
    "color" TEXT,
    "createdAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" TIMESTAMP(3) NOT NULL,

    CONSTRAINT "ClientList_pkey" PRIMARY KEY ("id")
);

-- CreateTable
CREATE TABLE "ClientListMember" (
    "listId" TEXT NOT NULL,
    "clientId" TEXT NOT NULL,
    "addedAt" TIMESTAMP(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "ClientListMember_pkey" PRIMARY KEY ("listId","clientId")
);

-- CreateIndex
CREATE INDEX "ClientList_businessIdentityId_idx" ON "ClientList"("businessIdentityId");

-- CreateIndex
CREATE UNIQUE INDEX "ClientList_businessIdentityId_name_key" ON "ClientList"("businessIdentityId", "name");

-- CreateIndex
CREATE INDEX "ClientListMember_clientId_idx" ON "ClientListMember"("clientId");

-- AddForeignKey
ALTER TABLE "ClientList" ADD CONSTRAINT "ClientList_businessIdentityId_fkey" FOREIGN KEY ("businessIdentityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientListMember" ADD CONSTRAINT "ClientListMember_listId_fkey" FOREIGN KEY ("listId") REFERENCES "ClientList"("id") ON DELETE CASCADE ON UPDATE CASCADE;

-- AddForeignKey
ALTER TABLE "ClientListMember" ADD CONSTRAINT "ClientListMember_clientId_fkey" FOREIGN KEY ("clientId") REFERENCES "CompanyClient"("id") ON DELETE CASCADE ON UPDATE CASCADE;

