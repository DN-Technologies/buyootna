import type { PrismaService } from '../../../../core/prisma/prisma.service';
import { adLabel, auditTargetLabels } from './audit-target-label.rules';

describe('audit target labels (السجل)', () => {
  it('names an ad by kind and area', () => {
    expect(
      adLabel({ category: 'APARTMENT', type: 'SALE', location: 'السالمية، شارع 2' }),
    ).toBe('شقة للبيع بالسالمية');
    expect(adLabel({ category: 'NOPE', type: 'X', location: null })).toBe('عقار');
  });

  it('labels each kind of entry, a deleted ad from its copy', async () => {
    const prisma = {
      property: {
        findMany: jest.fn().mockResolvedValue([
          { id: 'p1', category: 'VILLA', type: 'RENT', location: 'الجابرية' },
        ]),
      },
      propertyDeletionLog: {
        findMany: jest.fn().mockResolvedValue([
          { propertyId: 'p2', snapshot: { category: 'LAND', type: 'SALE', location: 'صباح الأحمد' } },
        ]),
      },
      report: { findMany: jest.fn().mockResolvedValue([{ id: 'r1', reportNumber: 1025 }]) },
    };
    const row = (id: string, targetType: string, targetId: string | null, metadata: unknown = null) => ({
      id,
      targetType,
      targetId,
      metadata,
    });

    const labels = await auditTargetLabels(prisma as unknown as PrismaService, [
      row('a', 'PROPERTY', 'p1'),
      row('b', 'PROPERTY', 'p2'),
      row('c', 'REPORT', 'r1'),
      row('d', 'PLAN', null, { planName: 'الذهبية' }),
      row('e', 'COUPON', null, { couponName: 'Byoutna10' }),
      row('f', 'USER', 'u1', { status: 'blocked' }),
      row('g', 'USER', 'u1', { title: 'تحديث' }),
      row('h', 'PROPERTY', 'gone'),
    ]);

    expect(Object.fromEntries(labels)).toEqual({
      a: 'فيلا للإيجار بالجابرية',
      b: 'أرض للبيع بصباح الأحمد',
      c: 'بلاغ RP-1025',
      d: 'الباقة الذهبية',
      e: 'Byoutna10',
      f: 'حظر الحساب',
      g: 'تحديث',
      h: null,
    });
  });

  it('queries nothing when no entry points at an ad or report', async () => {
    const prisma = {
      property: { findMany: jest.fn() },
      propertyDeletionLog: { findMany: jest.fn() },
      report: { findMany: jest.fn() },
    };
    await auditTargetLabels(prisma as unknown as PrismaService, [
      { id: 'x', targetType: 'COUPON', targetId: null, metadata: null },
    ]);
    expect(prisma.property.findMany).not.toHaveBeenCalled();
    expect(prisma.report.findMany).not.toHaveBeenCalled();
  });
});
