-- Events the API writes itself (search, listing view, payment, push,
-- feature use) come from no app install, so they carry no anonId. Only
-- relaxes a constraint: no data changes. On the partitioned parent this
-- applies to every partition.
ALTER TABLE "AnalyticsEvent" ALTER COLUMN "anonId" DROP NOT NULL;
