import {
  BadRequestException,
  ConflictException,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';

import { providerBadge } from '../provider-badge';
import { ProviderReviewService } from '../review/provider-review.service';

const IDENTITY = '11111111-1111-4111-8111-111111111111';
const CHECK = '22222222-2222-4222-8222-222222222222';
const FUTURE = new Date('2099-01-01T00:00:00Z');

function setup(
  opts: {
    status?: string;
    check?: Record<string, unknown> | null;
  } = {},
) {
  const data = {
    id: 'd1',
    identityId: IDENTITY,
    name: 'أبو عبدالله',
    mainTrade: 'electrical',
    trades: [],
    services: ['electrical.wiring'],
    status: opts.status ?? 'PENDING',
    identity: { userId: 'u1' },
  };
  const check =
    opts.check === null
      ? null
      : {
          id: CHECK,
          identityId: IDENTITY,
          status: 'PENDING',
          civilIdNumber: '288052012345',
          civilIdExpiry: FUTURE,
          frontKey: 'provider-id-checks/x/f.jpg',
          backKey: 'provider-id-checks/x/b.jpg',
          selfieKey: 'provider-id-checks/x/s.jpg',
          reviewedAt: null,
          identity: { userId: 'u1' },
          ...(opts.check ?? {}),
        };
  const prisma = {
    providerIdentityData: {
      findUnique: jest.fn().mockImplementation((args: { include?: unknown }) =>
        Promise.resolve(
          (args.include as { identity?: { select?: { providerChecks?: unknown } } })
            ?.identity?.select?.providerChecks
            ? {
                ...data,
                identity: {
                  user: { id: 'u1', phone: '+96599998888' },
                  providerChecks: check ? [check] : [],
                },
              }
            : data,
        ),
      ),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    providerIdentityCheck: {
      findFirst: jest.fn().mockResolvedValue(check),
      update: jest.fn().mockResolvedValue({}),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((fn: (tx: unknown) => unknown) =>
    fn(prisma),
  );
  const storage = {
    signedMediaUrl: jest.fn().mockResolvedValue('https://s3/signed?X-Amz=1'),
    isPubliclyReadable: jest.fn().mockResolvedValue(false),
  };
  const audit = { record: jest.fn().mockResolvedValue(undefined) };
  const notifier = { notify: jest.fn().mockResolvedValue(undefined) };
  const service = new ProviderReviewService(
    prisma as never,
    storage as never,
    audit as never,
    notifier as never,
  );
  return { service, prisma, storage, audit, notifier };
}

describe('ProviderReviewService', () => {
  describe('approve', () => {
    it('approves the profile and its check, audited in the same transaction, then tells the provider', async () => {
      const { service, prisma, audit, notifier } = setup();
      await service.approve(IDENTITY, 'admin-1');
      expect(prisma.providerIdentityData.updateMany).toHaveBeenCalledWith({
        where: { identityId: IDENTITY, status: 'PENDING' },
        data: expect.objectContaining({
          status: 'APPROVED',
          reviewedById: 'admin-1',
        }),
      });
      expect(prisma.providerIdentityCheck.update).toHaveBeenCalledWith({
        where: { id: CHECK },
        data: expect.objectContaining({ status: 'APPROVED' }),
      });
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'PROVIDER_APPROVED',
          actorAdminId: 'admin-1',
          targetType: 'PROVIDER',
          targetId: IDENTITY,
          targetUserId: 'u1',
        }),
        prisma,
      );
      expect(notifier.notify).toHaveBeenCalledWith('u1', IDENTITY, 'approved');
    });

    it('needs a complete check with a civil ID that has not expired', async () => {
      await expect(
        setup({ check: { selfieKey: null } }).service.approve(IDENTITY, 'a'),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        setup({ check: null }).service.approve(IDENTITY, 'a'),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        setup({ check: { civilIdExpiry: new Date('2020-01-01') } }).service.approve(
          IDENTITY,
          'a',
        ),
      ).rejects.toThrow('منتهية');
      await expect(
        setup({ check: { civilIdExpiry: null } }).service.approve(IDENTITY, 'a'),
      ).rejects.toThrow('بلا تاريخ انتهاء');
    });

    it('only an application waiting for review; a second admin at the same moment gets 409', async () => {
      await expect(
        setup({ status: 'APPROVED' }).service.approve(IDENTITY, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);

      const { service, prisma, notifier } = setup();
      prisma.providerIdentityData.updateMany.mockResolvedValue({ count: 0 });
      await expect(service.approve(IDENTITY, 'a')).rejects.toBeInstanceOf(
        ConflictException,
      );
      expect(notifier.notify).not.toHaveBeenCalled();
    });

    it('nothing is decided when the audit entry fails', async () => {
      const { service, audit, notifier } = setup();
      audit.record.mockRejectedValue(new Error('audit down'));
      await expect(service.approve(IDENTITY, 'a')).rejects.toThrow('audit down');
      expect(notifier.notify).not.toHaveBeenCalled();
    });
  });

  describe('request changes', () => {
    it('splits profile reasons from ID reasons; an ID reason sends the check back', async () => {
      const { service, prisma, audit, notifier } = setup();
      await service.requestChanges(
        IDENTITY,
        { issues: { bio: ' قصيرة جداً ', selfie: 'غير واضحة', front: '  ' } },
        'admin-1',
      );
      expect(prisma.providerIdentityData.updateMany).toHaveBeenCalledWith({
        where: { identityId: IDENTITY, status: 'PENDING' },
        data: expect.objectContaining({
          status: 'CHANGES_REQUESTED',
          reviewIssues: { bio: 'قصيرة جداً' },
        }),
      });
      expect(prisma.providerIdentityCheck.update).toHaveBeenCalledWith({
        where: { id: CHECK },
        data: expect.objectContaining({
          status: 'CHANGES_REQUESTED',
          issues: { selfie: 'غير واضحة' },
        }),
      });
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'PROVIDER_CHANGES_REQUESTED',
          metadata: expect.objectContaining({
            fields: ['bio', 'selfie'],
            newIdCheckNeeded: true,
          }),
        }),
        prisma,
      );
      expect(notifier.notify).toHaveBeenCalledWith(
        'u1',
        IDENTITY,
        'changes-requested',
      );
    });

    it('with no ID reason the check counts as confirmed (no new photos needed)', async () => {
      const { service, prisma } = setup();
      await service.requestChanges(
        IDENTITY,
        { issues: { note: 'أضف صوراً لأعمالك' } },
        'admin-1',
      );
      expect(prisma.providerIdentityCheck.update).toHaveBeenCalledWith({
        where: { id: CHECK },
        data: expect.objectContaining({ status: 'APPROVED' }),
      });
    });

    it('needs at least one reason, known fields only', async () => {
      const { service } = setup();
      await expect(
        service.requestChanges(IDENTITY, { issues: { bio: ' ' } }, 'a'),
      ).rejects.toThrow('حدد البيانات المطلوب تعديلها');
      await expect(
        service.requestChanges(IDENTITY, { issues: { password: 'x' } }, 'a'),
      ).rejects.toThrow('حقل غير معروف: password');
      await expect(
        service.requestChanges(IDENTITY, { issues: { bio: 'x'.repeat(501) } }, 'a'),
      ).rejects.toThrow('طويل جداً');
    });
  });

  describe('reject', () => {
    it('needs a reason, closes every open check, and tells the provider', async () => {
      const { service, prisma, audit, notifier } = setup();
      await expect(
        service.reject(IDENTITY, { reason: '  ' }, 'a'),
      ).rejects.toThrow('اكتب سبب الرفض');
      await service.reject(IDENTITY, { reason: 'الصورة لا تطابق البطاقة' }, 'admin-1');
      expect(prisma.providerIdentityData.updateMany).toHaveBeenCalledWith({
        where: {
          identityId: IDENTITY,
          status: { in: ['PENDING', 'CHANGES_REQUESTED'] },
        },
        data: expect.objectContaining({
          status: 'REJECTED',
          reviewIssues: { note: 'الصورة لا تطابق البطاقة' },
        }),
      });
      // Not holding the civil ID any more; its images go 90 days from now
      expect(prisma.providerIdentityCheck.updateMany).toHaveBeenCalledWith({
        where: {
          identityId: IDENTITY,
          status: { in: ['DRAFT', 'PENDING', 'APPROVED'] },
        },
        data: expect.objectContaining({ status: 'REJECTED' }),
      });
      expect(audit.record).toHaveBeenCalledWith(
        expect.objectContaining({
          action: 'PROVIDER_REJECTED',
          reason: 'الصورة لا تطابق البطاقة',
        }),
        prisma,
      );
      expect(notifier.notify).toHaveBeenCalledWith('u1', IDENTITY, 'rejected');
    });

    it('a decided application cannot be rejected', async () => {
      await expect(
        setup({ status: 'APPROVED' }).service.reject(IDENTITY, { reason: 'x' }, 'a'),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  describe('ID images', () => {
    it('audits the view before signing a 60-second, uncached link', async () => {
      const { service, storage, audit } = setup();
      const order: string[] = [];
      audit.record.mockImplementation(() => {
        order.push('audit');
        return Promise.resolve();
      });
      storage.signedMediaUrl.mockImplementation(() => {
        order.push('sign');
        return Promise.resolve('https://s3/signed');
      });
      const res = await service.imageUrl(IDENTITY, CHECK, 'selfie', 'admin-1');
      expect(res).toEqual({ url: 'https://s3/signed', expiresInSeconds: 60 });
      expect(order).toEqual(['audit', 'sign']);
      expect(storage.signedMediaUrl).toHaveBeenCalledWith(
        'provider-id-checks/x/s.jpg',
        60,
      );
      expect(audit.record).toHaveBeenCalledWith({
        actorAdminId: 'admin-1',
        action: 'PROVIDER_ID_IMAGE_VIEWED',
        targetType: 'PROVIDER_ID_CHECK',
        targetId: CHECK,
        targetUserId: 'u1',
        metadata: { identityId: IDENTITY, side: 'selfie' },
      });
    });

    it('no link when the audit entry fails', async () => {
      const { service, storage, audit } = setup();
      audit.record.mockRejectedValue(new Error('audit down'));
      await expect(
        service.imageUrl(IDENTITY, CHECK, 'front', 'a'),
      ).rejects.toThrow('audit down');
      expect(storage.signedMediaUrl).not.toHaveBeenCalled();
    });

    it('a deleted image, or a check of another provider, is 404', async () => {
      await expect(
        setup({ check: { frontKey: null } }).service.imageUrl(IDENTITY, CHECK, 'front', 'a'),
      ).rejects.toBeInstanceOf(NotFoundException);
      const { service, prisma } = setup();
      prisma.providerIdentityCheck.findFirst.mockResolvedValue(null);
      await expect(
        service.imageUrl(IDENTITY, CHECK, 'front', 'a'),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.providerIdentityCheck.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({ where: { id: CHECK, identityId: IDENTITY } }),
      );
    });

    it('refuses to sign a link to an image anyone could open without it', async () => {
      const { service, storage, audit } = setup();
      storage.isPubliclyReadable.mockResolvedValue(true);
      await expect(
        service.imageUrl(IDENTITY, CHECK, 'front', 'a'),
      ).rejects.toBeInstanceOf(ServiceUnavailableException);
      expect(audit.record).not.toHaveBeenCalled();
      expect(storage.signedMediaUrl).not.toHaveBeenCalled();
    });

    it('the detail never carries a storage key', async () => {
      const { service } = setup();
      const detail = await service.detail(IDENTITY);
      expect(JSON.stringify(detail)).not.toContain('provider-id-checks/');
      expect(detail.checks[0].images).toEqual({
        front: true,
        back: true,
        selfie: true,
      });
    });
  });
});

describe('providerBadge («موثّق»)', () => {
  const now = new Date('2027-01-01T00:00:00Z');
  it('verified while approved with a valid civil ID', () => {
    expect(
      providerBadge('APPROVED', { status: 'APPROVED', civilIdExpiry: FUTURE }, now),
    ).toBe('VERIFIED');
  });
  it('lost when the civil ID expires', () => {
    expect(
      providerBadge(
        'APPROVED',
        { status: 'APPROVED', civilIdExpiry: new Date('2027-01-01T00:00:00Z') },
        now,
      ),
    ).toBe('EXPIRED');
  });
  it('none unless both the profile and the check are approved', () => {
    expect(
      providerBadge('PENDING', { status: 'APPROVED', civilIdExpiry: FUTURE }, now),
    ).toBe('NONE');
    expect(
      providerBadge('APPROVED', { status: 'CHANGES_REQUESTED', civilIdExpiry: FUTURE }, now),
    ).toBe('NONE');
    expect(providerBadge('APPROVED', null, now)).toBe('NONE');
  });
});
