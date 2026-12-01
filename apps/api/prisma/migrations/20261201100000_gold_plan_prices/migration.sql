-- Owner: الباقة الذهبية is now 1 ad 3 KD / 3 ads 9 KD (was 7 / 17.5).
-- Past purchases and invoices keep the price they were paid at.

-- The tier's "from" price
UPDATE "Plan" SET "price" = 3, "updatedAt" = CURRENT_TIMESTAMP WHERE "slug" = 'gold';

UPDATE "PlanPackage" pp SET "price" = v."price", "updatedAt" = CURRENT_TIMESTAMP
FROM (VALUES
  (1, 3::double precision),
  (3, 9)
) AS v("adsCount", "price"),
"Plan" p
WHERE pp."planId" = p."id"
  AND p."slug" = 'gold'
  AND pp."adsCount" = v."adsCount";
