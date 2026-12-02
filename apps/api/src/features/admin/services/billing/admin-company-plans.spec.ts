import { NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';
import { AdminPlanCatalogService } from './admin-plan-catalog.service';

// SMS invoices per company plan, editable in admin (owner, Q28)
describe('AdminPlanCatalogService company plans', () => {
  const prisma = {
    companyPlan: {
      findMany: jest.fn(),
      findUnique: jest.fn(),
      update: jest.fn(),
    },
  };
  const auditLog = { log: jest.fn() };
  const service = new AdminPlanCatalogService(
    prisma as unknown as PrismaService,
    auditLog as unknown as AdminAuditLogService,
  );

  it('changes only the SMS allowance, and logs it', async () => {
    prisma.companyPlan.findUnique.mockResolvedValue({
      id: 'cp-1',
      smsInvoiceAllowance: 30,
    });
    prisma.companyPlan.update.mockResolvedValue({
      id: 'cp-1',
      smsInvoiceAllowance: 40,
    });
    await service.updateCompanyPlan(
      'cp-1',
      { smsInvoiceAllowance: 40 },
      'admin-1',
    );
    expect(prisma.companyPlan.update).toHaveBeenCalledWith({
      where: { id: 'cp-1' },
      data: { smsInvoiceAllowance: 40 },
    });
    expect(auditLog.log).toHaveBeenCalledWith(
      expect.objectContaining({
        actorAdminId: 'admin-1',
        targetType: 'COMPANY_PLAN',
        metadata: {
          before: { smsInvoiceAllowance: 30 },
          changes: { smsInvoiceAllowance: 40 },
        },
      }),
    );
  });

  it('an unknown plan is not found', async () => {
    prisma.companyPlan.findUnique.mockResolvedValue(null);
    await expect(
      service.updateCompanyPlan('x', { smsInvoiceAllowance: 1 }, 'admin-1'),
    ).rejects.toBeInstanceOf(NotFoundException);
  });
});
