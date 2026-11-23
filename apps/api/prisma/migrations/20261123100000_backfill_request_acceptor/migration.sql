-- A public request is a claim: the accepting company is on it
-- (acceptedByIdentityId). Older accepted requests may not have it, and
-- then showed up for every company (QA Critical). Fill it in where it can
-- be known; only empty values are set, none is changed.

-- 1. From the offer the client accepted
UPDATE "CompanyRequest" AS r
SET "acceptedByIdentityId" = o."providerIdentityId"
FROM "RequestOffer" AS o
WHERE r."status" = 'ACCEPTED'
  AND r."acceptedByIdentityId" IS NULL
  AND o."requestId" = r."id"
  AND o."status" = 'ACCEPTED';

-- 2. A request sent to one company: that company
UPDATE "CompanyRequest"
SET "acceptedByIdentityId" = "targetIdentityId"
WHERE "status" = 'ACCEPTED'
  AND "acceptedByIdentityId" IS NULL
  AND "targetIdentityId" IS NOT NULL;
