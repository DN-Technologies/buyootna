-- Report SLA emails (super-admin plan P1-4): when each was sent. Nullable,
-- additive; existing rows stay null (nothing sent).
ALTER TABLE "Report" ADD COLUMN     "slaEscalatedAt" TIMESTAMP(3),
ADD COLUMN     "slaWarnedAt" TIMESTAMP(3);
