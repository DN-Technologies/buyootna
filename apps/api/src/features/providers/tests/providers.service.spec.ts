import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';

import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { ProvidersService } from '../providers.service';

// A 1×1 PNG: passes the byte check
const PNG = Buffer.from(
  '89504e470d0a1a0a0000000d49484452000000010000000108060000001f15c4890000000d4944415478da63f8ffff3f0005fe02fea7d5c0b50000000049454e44ae426082',
  'hex',
);
const file = (buffer = PNG) =>
  ({ buffer, size: buffer.length }) as Express.Multer.File;

const provider: RequestUser = {
  userId: 'u1',
  identityId: 'p1',
  identityType: 'PROVIDER',
} as RequestUser;

/** The argument a mock got, typed for the assertions. */
function argOf(mock: jest.Mock, call = 0, index = 0): Record<string, unknown> {
  const calls = mock.mock.calls as unknown[][];
  return calls[call][index] as Record<string, unknown>;
}

function setup(data: Record<string, unknown> = {}) {
  const row = {
    identityId: 'p1',
    name: 'أحمد محمد',
    mainTrade: 'electrical',
    trades: [],
    services: ['electrical.wiring'],
    serviceAreas: ['حولي'],
    portfolio: [],
    avatarUrl: null,
    status: 'DRAFT',
    ...data,
  };
  const prisma = {
    identity: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'p1' }),
    },
    providerIdentityData: {
      findUnique: jest.fn().mockResolvedValue(row),
      update: jest.fn().mockResolvedValue(row),
    },
    providerIdentityCheck: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn().mockResolvedValue({ id: 'c1', status: 'DRAFT' }),
      update: jest.fn(),
      delete: jest.fn(),
    },
    $executeRaw: jest.fn(),
    $executeRawUnsafe: jest.fn(),
    $queryRaw: jest.fn().mockResolvedValue([]),
    $transaction: jest.fn(),
  };
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: typeof prisma) => unknown)(prisma)
      : Promise.all(arg as unknown[]),
  );
  const storage = {
    uploadPrivate: jest
      .fn()
      .mockImplementation(() => Promise.resolve(`k${Math.random()}`)),
    uploadFile: jest.fn().mockResolvedValue('https://x/a.png'),
    deleteKey: jest.fn(),
    deleteFile: jest.fn(),
    // The bucket policy keeps provider-id-checks/ private
    isPubliclyReadable: jest.fn().mockResolvedValue(false),
  };
  const service = new ProvidersService(prisma as never, storage as never);
  return { service, prisma, storage };
}

const checkDto = {
  civilIdNumber: '٢٨٨٠٥٢٠١٢٣٤٥',
  civilIdExpiry: '2099-01-01',
  declaration: true,
};

describe('ProvidersService', () => {
  it('lists the trades with their services', () => {
    const { service } = setup();
    const trades = service.trades();
    expect(
      trades.find((t) => t.id === 'plumbing')?.services.length,
    ).toBeGreaterThan(0);
  });

  describe('create', () => {
    it('adds a DRAFT provider profile, not active, with the terms recorded', async () => {
      const { service, prisma } = setup();
      await service.create(
        { ...provider, identityType: 'INDIVIDUAL' },
        {
          name: ' أحمد محمد ',
          mainTrade: 'electrical',
          trades: ['electrical', 'ac'],
          services: ['electrical.wiring', 'ac.install'],
          acceptTerms: true,
        },
      );
      expect(argOf(prisma.identity.create).data).toMatchObject({
        type: 'PROVIDER',
        isActive: false,
        userId: 'u1',
        termsAcceptedAt: expect.any(Date) as Date,
        providerData: { create: { name: 'أحمد محمد', trades: ['ac'] } },
      });
    });

    it('refuses an unknown trade, and a service of another trade', async () => {
      const { service } = setup();
      await expect(
        service.create(provider, {
          name: 'أحمد',
          mainTrade: 'astrology',
          acceptTerms: true,
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
      await expect(
        service.create(provider, {
          name: 'أحمد',
          mainTrade: 'electrical',
          services: ['plumbing.leaks'],
          acceptTerms: true,
        }),
      ).rejects.toThrow('خدمة لا تتبع التخصصات المختارة');
    });

    it('one provider profile per account', async () => {
      const { service, prisma } = setup();
      prisma.identity.findFirst.mockResolvedValue({ id: 'old' });
      await expect(
        service.create(provider, {
          name: 'أحمد',
          mainTrade: 'electrical',
          acceptTerms: true,
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });
  });

  it('only a provider persona edits a provider profile', async () => {
    const { service } = setup();
    await expect(
      service.update(
        { ...provider, identityType: 'COMPANY' },
        {
          bio: 'x',
        },
      ),
    ).rejects.toBeInstanceOf(ForbiddenException);
  });

  // «رسائل بيوتنا الرسمية»: no provider may pose as Buyootna
  describe('reserved names', () => {
    const reserved = {
      response: expect.objectContaining({ code: 'RESERVED_NAME' }) as unknown,
    };

    it('refuses a new provider named «بيوتنا» or «دعم بيوتنا»', async () => {
      const { service, prisma } = setup();
      for (const name of ['بيوتنا', 'دعم بيوتنا']) {
        await expect(
          service.create(
            { ...provider, identityType: 'INDIVIDUAL' },
            { name, mainTrade: 'electrical', acceptTerms: true },
          ),
        ).rejects.toMatchObject(reserved);
      }
      expect(prisma.identity.create).not.toHaveBeenCalled();
    });

    it('refuses a rename to Buyootna, but keeps a name already on file', async () => {
      const { service, prisma } = setup();
      await expect(
        service.update(provider, { name: 'Buyootna Support' }),
      ).rejects.toMatchObject(reserved);
      expect(prisma.providerIdentityData.update).not.toHaveBeenCalled();

      const named = setup({ name: 'بيوتنا' });
      await expect(
        named.service.update(provider, { name: 'بيوتنا', bio: 'كهربائي' }),
      ).resolves.toBeDefined();
    });
  });

  it('the name is locked once the application is sent', async () => {
    const { service } = setup({ status: 'PENDING' });
    await expect(
      service.update(provider, { name: 'اسم آخر' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    await expect(
      service.update(provider, { acceptingRequests: false }),
    ).resolves.toBeDefined();
  });

  describe('identity check', () => {
    it('keeps the three photos private and the civil ID in Western digits', async () => {
      const { service, prisma, storage } = setup();
      await service.saveIdentityCheck(provider, checkDto, {
        front: [file()],
        back: [file()],
        selfie: [file()],
      });
      expect(storage.uploadPrivate).toHaveBeenCalledTimes(3);
      expect(storage.uploadFile).not.toHaveBeenCalled();
      expect(argOf(storage.uploadPrivate, 0, 1)).toBe('provider-id-checks/p1');
      expect(argOf(prisma.providerIdentityCheck.create).data).toMatchObject({
        civilIdNumber: '288052012345',
        status: 'DRAFT',
      });
    });

    it('refuses and deletes the photos when the bucket would let anyone read them', async () => {
      const { service, prisma, storage } = setup();
      storage.isPubliclyReadable.mockResolvedValue(true);
      await expect(
        service.saveIdentityCheck(provider, checkDto, {
          front: [file()],
          back: [file()],
          selfie: [file()],
        }),
      ).rejects.toThrow('تعذر حفظ صور الهوية بشكل آمن');
      expect(storage.deleteKey).toHaveBeenCalledTimes(3);
      expect(prisma.providerIdentityCheck.create).not.toHaveBeenCalled();
    });

    it('needs the declaration, all three photos, real images and a valid ID', async () => {
      const { service, storage } = setup();
      const all = { front: [file()], back: [file()], selfie: [file()] };
      await expect(
        service.saveIdentityCheck(
          provider,
          { ...checkDto, declaration: false },
          all,
        ),
      ).rejects.toThrow('يجب الإقرار');
      await expect(
        service.saveIdentityCheck(provider, checkDto, {
          front: [file()],
          back: [file()],
        }),
      ).rejects.toThrow('صورة السلفي مطلوبة');
      await expect(
        service.saveIdentityCheck(provider, checkDto, {
          ...all,
          selfie: [file(Buffer.from('not an image at all, just text'))],
        }),
      ).rejects.toThrow('يجب أن تكون صورة');
      await expect(
        service.saveIdentityCheck(
          provider,
          { ...checkDto, civilIdNumber: '1234' },
          all,
        ),
      ).rejects.toThrow('12 رقماً');
      await expect(
        service.saveIdentityCheck(
          provider,
          { ...checkDto, civilIdExpiry: '2001-01-01' },
          all,
        ),
      ).rejects.toThrow('منتهية الصلاحية');
      expect(storage.uploadPrivate).not.toHaveBeenCalled();
    });

    it('a civil ID already held by another provider is refused', async () => {
      const { service, prisma } = setup();
      prisma.providerIdentityCheck.findFirst.mockResolvedValueOnce({
        id: 'other',
      });
      await expect(
        service.saveIdentityCheck(provider, checkDto, {
          front: [file()],
          back: [file()],
          selfie: [file()],
        }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('a check not sent yet is replaced and its photos deleted', async () => {
      const { service, prisma, storage } = setup();
      prisma.providerIdentityCheck.findFirst
        .mockResolvedValueOnce(null) // civil ID free
        .mockResolvedValueOnce({
          id: 'old',
          status: 'DRAFT',
          frontKey: 'a',
          backKey: 'b',
          selfieKey: 'c',
        });
      await service.saveIdentityCheck(provider, checkDto, {
        front: [file()],
        back: [file()],
        selfie: [file()],
      });
      expect(prisma.providerIdentityCheck.delete).toHaveBeenCalledWith({
        where: { id: 'old' },
      });
      expect(
        (storage.deleteKey.mock.calls as string[][]).map((c) => c[0]),
      ).toEqual(['a', 'b', 'c']);
    });
  });

  describe('submit', () => {
    it('says what is missing', async () => {
      const { service } = setup({ services: [], serviceAreas: [] });
      await expect(service.submit(provider)).rejects.toThrow(
        'أكمل قبل الإرسال: الخدمات، مناطق الخدمة، تحقق الهوية',
      );
    });

    it('sends the profile and its check for review', async () => {
      const { service, prisma } = setup();
      prisma.providerIdentityCheck.findFirst.mockResolvedValue({
        id: 'c1',
        status: 'DRAFT',
        civilIdNumber: '288052012345',
        frontKey: 'a',
        backKey: 'b',
        selfieKey: 'c',
      });
      // the civil ID is free
      prisma.providerIdentityCheck.findFirst
        .mockResolvedValueOnce({
          id: 'c1',
          status: 'DRAFT',
          civilIdNumber: '288052012345',
          frontKey: 'a',
          backKey: 'b',
          selfieKey: 'c',
        })
        .mockResolvedValueOnce(null);
      await service.submit(provider);
      expect(argOf(prisma.providerIdentityData.update).data).toMatchObject({
        status: 'PENDING',
      });
      expect(prisma.providerIdentityCheck.update).toHaveBeenCalledWith({
        where: { id: 'c1' },
        data: expect.objectContaining({ status: 'PENDING' }) as object,
      });
    });

    it('a sent application cannot be sent again', async () => {
      const { service } = setup({ status: 'PENDING' });
      await expect(service.submit(provider)).rejects.toThrow('قيد المراجعة');
    });
  });
});
