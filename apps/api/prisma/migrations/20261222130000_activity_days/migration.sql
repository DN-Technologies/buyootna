-- «النشاط اليومي» (super-admin plan, P0-5): one row per persona per Kuwait
-- day, for DAU / WAU / MAU. Additive only: one new table, nothing existing
-- changes and no row is written. No IP address or device id is stored.
-- CreateTable
CREATE TABLE "ActivityDay" (
    "day" DATE NOT NULL,
    "identityId" TEXT NOT NULL,
    "userId" TEXT NOT NULL,
    "identityType" "IdentityType" NOT NULL,
    "firstAt" TIMESTAMP(3) NOT NULL,
    "lastAt" TIMESTAMP(3) NOT NULL,
    "requests" INTEGER NOT NULL DEFAULT 1,
    "platform" TEXT,
    "appVersion" TEXT,

    CONSTRAINT "ActivityDay_pkey" PRIMARY KEY ("identityId","day")
);

-- CreateIndex
CREATE INDEX "ActivityDay_day_idx" ON "ActivityDay"("day");

-- CreateIndex
CREATE INDEX "ActivityDay_userId_day_idx" ON "ActivityDay"("userId", "day");

-- AddForeignKey
ALTER TABLE "ActivityDay" ADD CONSTRAINT "ActivityDay_identityId_fkey" FOREIGN KEY ("identityId") REFERENCES "Identity"("id") ON DELETE CASCADE ON UPDATE CASCADE;

