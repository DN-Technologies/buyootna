-- «منح ميزة»: per-credit benefits granted by the admin (additive, nullable)
ALTER TABLE "UserPlanSlot" ADD COLUMN "perkMaxImagesPerAd" INTEGER;
ALTER TABLE "UserPlanSlot" ADD COLUMN "perkDurationDays" INTEGER;
ALTER TABLE "UserPlanSlot" ADD COLUMN "perkPrioritySearch" BOOLEAN;
ALTER TABLE "UserPlanSlot" ADD COLUMN "perkFeatured" BOOLEAN;
ALTER TABLE "UserPlanSlot" ADD COLUMN "perksUntil" TIMESTAMP(3);
