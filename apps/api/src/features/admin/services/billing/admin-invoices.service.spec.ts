import { Test, TestingModule } from '@nestjs/testing';
import { AdminInvoicesService } from './admin-invoices.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { InvoicesService } from '../../../invoices/invoices.service';

describe('AdminInvoicesService', () => {
  let service: AdminInvoicesService;
  let prisma: {
    adminActionLog: { findMany: jest.Mock };
    discountCode: { findMany: jest.Mock };
  };
  let invoicesService: { findUserInvoices: jest.Mock };

  beforeEach(async () => {
    prisma = {
      adminActionLog: { findMany: jest.fn().mockResolvedValue([]) },
      discountCode: { findMany: jest.fn().mockResolvedValue([]) },
    };
    invoicesService = {
      findUserInvoices: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminInvoicesService,
        { provide: PrismaService, useValue: prisma },
        { provide: InvoicesService, useValue: invoicesService },
      ],
    }).compile();

    service = module.get<AdminInvoicesService>(AdminInvoicesService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getInvoicesForUser', () => {
    it('delegates to InvoicesService.findUserInvoices', async () => {
      await service.getInvoicesForUser('user-1');
      expect(invoicesService.findUserInvoices).toHaveBeenCalledWith('user-1');
    });
  });

  describe('getCouponHistoryForUser', () => {
    it('queries AdminActionLog scoped to coupon actions for the user', async () => {
      await service.getCouponHistoryForUser('user-1');
      expect(prisma.adminActionLog.findMany).toHaveBeenCalledWith({
        where: {
          targetUserId: 'user-1',
          action: { in: ['COUPON_GRANTED', 'COUPON_BULK_GRANTED'] },
        },
        orderBy: { createdAt: 'desc' },
      });
    });

    it('maps metadata into a flat coupon history row', async () => {
      prisma.adminActionLog.findMany.mockResolvedValue([
        {
          id: 'log-1',
          metadata: { couponCode: 'PROMO10', couponName: 'Byoutna10' },
          createdAt: new Date('2026-09-01T00:00:00Z'),
        },
      ]);

      const result = await service.getCouponHistoryForUser('user-1');

      expect(result).toEqual([
        {
          id: 'log-1',
          couponCode: 'PROMO10',
          couponName: 'Byoutna10',
          grantedAt: '2026-09-01T00:00:00.000Z',
          // The code isn't there any more: finished
          validUntil: null,
          status: 'EXPIRED',
        },
      ]);
    });

    it('reads «صالح حتى» and نشط / منتهي from the code', async () => {
      const now = new Date('2026-12-13T00:00:00Z');
      prisma.adminActionLog.findMany.mockResolvedValue([
        { id: 'a', metadata: { couponCode: 'live10', couponName: 'L' }, createdAt: now },
        { id: 'b', metadata: { couponCode: 'OLD10', couponName: 'O' }, createdAt: now },
        { id: 'c', metadata: { couponCode: 'FULL10', couponName: 'F' }, createdAt: now },
      ]);
      const base = { isActive: true, startsAt: null, maxUses: null, usedCount: 0 };
      prisma.discountCode.findMany.mockResolvedValue([
        { ...base, code: 'LIVE10', expiresAt: new Date('2026-12-30T00:00:00Z') },
        { ...base, code: 'OLD10', expiresAt: new Date('2026-12-01T00:00:00Z') },
        { ...base, code: 'FULL10', expiresAt: null, maxUses: 5, usedCount: 5 },
      ]);

      const rows = await service.getCouponHistoryForUser('user-1', now);

      expect(prisma.discountCode.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { code: { in: ['LIVE10', 'OLD10', 'FULL10'] } } }),
      );
      expect(rows.map((r) => [r.couponCode, r.status, r.validUntil])).toEqual([
        ['live10', 'ACTIVE', '2026-12-30T00:00:00.000Z'],
        ['OLD10', 'EXPIRED', '2026-12-01T00:00:00.000Z'],
        ['FULL10', 'EXPIRED', null],
      ]);
    });

    it('falls back to empty strings when metadata is missing fields', async () => {
      prisma.adminActionLog.findMany.mockResolvedValue([
        {
          id: 'log-1',
          metadata: null,
          createdAt: new Date('2026-09-01T00:00:00Z'),
        },
      ]);

      const result = await service.getCouponHistoryForUser('user-1');

      expect(result[0].couponCode).toBe('');
      expect(result[0].couponName).toBe('');
    });
  });
});
