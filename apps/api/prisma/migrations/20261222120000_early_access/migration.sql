-- Business Stories B7 «وصول مبكر» (additive): a private story's public
-- copy, published by the F3 scheduler at publicAt.
ALTER TABLE "Story" ADD COLUMN "publicAt" TIMESTAMP(3);
ALTER TABLE "Story" ADD COLUMN "earlyAccessOfId" TEXT;

CREATE UNIQUE INDEX "Story_earlyAccessOfId_key" ON "Story"("earlyAccessOfId");

ALTER TABLE "Story" ADD CONSTRAINT "Story_earlyAccessOfId_fkey"
  FOREIGN KEY ("earlyAccessOfId") REFERENCES "Story"("id")
  ON DELETE SET NULL ON UPDATE CASCADE;
