-- The invoice design (BUYOOTNA IVC1): «تاريخ الاستحقاق», «المشروع» and the
-- client's «الموقع» on a company's client invoice. Optional; older rows null.
ALTER TABLE "CompanyInvoice" ADD COLUMN "dueDate" TIMESTAMP(3);
ALTER TABLE "CompanyInvoice" ADD COLUMN "project" TEXT;
ALTER TABLE "CompanyInvoice" ADD COLUMN "clientLocation" TEXT;
