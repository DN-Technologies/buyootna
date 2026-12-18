import { BadRequestException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import type { PreferencesNotifier } from '../preferences/preferences.notifier';
import { PreferencesService } from '../preferences/preferences.service';

const NOW = new Date('2026-12-18T10:00:00.000Z');
const persona = (type: string, name = 'سارة') => ({
  id: 'cust',
  type,
  individualData: { name, avatarUrl: null },
  companyData: null,
  officeData: null,
  user: { id: 'u-cust', name },
});
type ById = { where: { id: string } };
const alert = { id: 'a1', type: 'PROPERTIES', operationType: 'SALE' };

function setup() {
  const prisma = {
    companyClient: {
      findFirst: jest
        .fn()
        .mockResolvedValue({ id: 'c1', clientIdentityId: 'cust' }),
      findMany: jest.fn().mockResolvedValue([]),
    },
    clientPreference: {
      findUnique: jest.fn().mockResolvedValue(null),
      upsert: jest
        .fn()
        .mockImplementation(({ create }: { create: unknown }) => create),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    preferenceShare: {
      findFirst: jest.fn().mockResolvedValue(null),
      findUnique: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      upsert: jest.fn().mockResolvedValue({ sharedAt: NOW }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    alert: {
      findMany: jest.fn().mockResolvedValue([alert]),
      count: jest.fn().mockResolvedValue(1),
      groupBy: jest.fn().mockResolvedValue([]),
    },
    identity: {
      findUnique: jest.fn().mockImplementation(({ where }: ById) => {
        if (where.id === 'cust')
          return Promise.resolve({
            ...persona('INDIVIDUAL'),
            userId: 'u-cust',
          });
        if (where.id === 'biz')
          return Promise.resolve({
            id: 'biz',
            type: 'OFFICE',
            userId: 'u-biz',
            // Its owner last used another persona: still shareable
            isActive: false,
            user: { isDisabled: false, isBlocked: false },
          });
        return Promise.resolve(null);
      }),
    },
    userBlock: { findFirst: jest.fn().mockResolvedValue(null) },
  };
  const clients = {
    companyOf: jest.fn().mockResolvedValue({ id: 'biz', userId: 'u-biz' }),
  };
  const notifier = { shared: jest.fn().mockResolvedValue(undefined) };
  const service = new PreferencesService(
    prisma as unknown as PrismaService,
    clients as unknown as CompanyClientsService,
    notifier as unknown as PreferencesNotifier,
  );
  return { prisma, clients, notifier, service };
}

describe('PreferencesService (D1): the business side', () => {
  it("another business's client is not found", async () => {
    const { prisma, service } = setup();
    prisma.companyClient.findFirst.mockResolvedValue(null);
    await expect(service.forClient('biz', 'c9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.companyClient.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'c9', companyIdentityId: 'biz' },
      }),
    );
  });

  it('without a share, none of the customer alerts', async () => {
    const { prisma, service } = setup();
    await expect(service.forClient('biz', 'c1')).resolves.toEqual({
      recorded: null,
      shared: null,
    });
    expect(prisma.preferenceShare.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          customerIdentityId: 'cust',
          businessIdentityId: 'biz',
          revokedAt: null,
        },
      }),
    );
    expect(prisma.alert.findMany).not.toHaveBeenCalled();
  });

  it('while shared: the live property alerts only', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findFirst.mockResolvedValue({
      sharedAt: NOW,
      customer: { userId: 'u-cust' },
      business: { userId: 'u-biz' },
    });
    await expect(service.forClient('biz', 'c1')).resolves.toEqual({
      recorded: null,
      shared: { sharedAt: NOW, alerts: [alert] },
    });
    expect(prisma.alert.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { identityId: 'cust', type: 'PROPERTIES', isActive: true },
      }),
    );
  });

  it('a block either way hides what was shared', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findFirst.mockResolvedValue({
      sharedAt: NOW,
      customer: { userId: 'u-cust' },
      business: { userId: 'u-biz' },
    });
    prisma.userBlock.findFirst.mockResolvedValue({ blockerUserId: 'u-cust' });
    await expect(service.forClient('biz', 'c1')).resolves.toEqual({
      recorded: null,
      shared: null,
    });
    expect(prisma.alert.findMany).not.toHaveBeenCalled();
  });

  it('an outside client has nothing shared', async () => {
    const { prisma, service } = setup();
    prisma.companyClient.findFirst.mockResolvedValue({
      id: 'c2',
      clientIdentityId: null,
    });
    await expect(service.forClient('biz', 'c2')).resolves.toEqual({
      recorded: null,
      shared: null,
    });
    expect(prisma.preferenceShare.findFirst).not.toHaveBeenCalled();
  });

  it('records a cleaned-up copy (no repeats, empty notes = none)', async () => {
    const { prisma, service } = setup();
    await service.record('biz', 'c1', {
      intent: 'RENT',
      categories: ['APARTMENT', 'APARTMENT'],
      governorateIds: ['hawally'],
      budgetMax: 500,
      notes: '  ',
    });
    expect(prisma.clientPreference.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clientId: 'c1' },
        create: {
          clientId: 'c1',
          intent: 'RENT',
          categories: ['APARTMENT'],
          governorateIds: ['hawally'],
          areaIds: [],
          budgetMin: null,
          budgetMax: 500,
          bedsMin: null,
          notes: null,
        },
      }),
    );
  });

  it('refuses a budget whose minimum is above its maximum', async () => {
    const { prisma, service } = setup();
    await expect(
      service.record('biz', 'c1', { budgetMin: 900, budgetMax: 500 }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.clientPreference.upsert).not.toHaveBeenCalled();
  });

  it('clears only its own client', async () => {
    const { prisma, service } = setup();
    prisma.companyClient.findFirst.mockResolvedValue(null);
    await expect(service.clear('biz', 'c9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.clientPreference.deleteMany).not.toHaveBeenCalled();
  });
});

describe('PreferencesService (D1): the customer side', () => {
  it('shares and tells the business', async () => {
    const { prisma, notifier, service } = setup();
    await expect(service.share('cust', 'biz', NOW)).resolves.toEqual({
      shared: true,
      sharedAt: NOW,
    });
    expect(prisma.preferenceShare.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: { sharedAt: NOW, revokedAt: null, dismissedAt: null },
      }),
    );
    expect(notifier.shared).toHaveBeenCalledWith({
      businessIdentityId: 'biz',
      businessUserId: 'u-biz',
      customerIdentityId: 'cust',
      customerName: 'سارة',
      lastSharedAt: null,
      now: NOW,
    });
  });

  it('sharing again while shared changes nothing', async () => {
    const { prisma, notifier, service } = setup();
    const earlier = new Date('2026-12-01T00:00:00.000Z');
    prisma.preferenceShare.findUnique.mockResolvedValue({
      sharedAt: earlier,
      revokedAt: null,
    });
    await expect(service.share('cust', 'biz', NOW)).resolves.toEqual({
      shared: true,
      sharedAt: earlier,
    });
    expect(prisma.preferenceShare.upsert).not.toHaveBeenCalled();
    expect(notifier.shared).not.toHaveBeenCalled();
  });

  it('needs a live saved search', async () => {
    const { prisma, service } = setup();
    prisma.alert.count.mockResolvedValue(0);
    await expect(service.share('cust', 'biz', NOW)).rejects.toBeInstanceOf(
      BadRequestException,
    );
    expect(prisma.preferenceShare.upsert).not.toHaveBeenCalled();
  });

  it.each([
    ['a company or office persona', 'biz', 'biz'],
    ['an unknown business', 'cust', 'nobody'],
    ['itself', 'cust', 'cust'],
  ])('refuses %s', async (_, customer, business) => {
    const { prisma, service } = setup();
    await expect(service.share(customer, business, NOW)).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.preferenceShare.upsert).not.toHaveBeenCalled();
  });

  it("refuses the same account's own business", async () => {
    const { prisma, service } = setup();
    prisma.identity.findUnique.mockImplementation(({ where }: ById) =>
      Promise.resolve(
        where.id === 'cust'
          ? { ...persona('INDIVIDUAL'), userId: 'u-same' }
          : {
              id: 'biz',
              type: 'COMPANY',
              userId: 'u-same',
              user: { isDisabled: false, isBlocked: false },
            },
      ),
    );
    await expect(service.share('cust', 'biz', NOW)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it.each([
    ['disabled', { isDisabled: true, isBlocked: false }],
    ['banned', { isDisabled: false, isBlocked: true }],
  ])('refuses a business whose account is %s', async (_, user) => {
    const { prisma, service } = setup();
    prisma.identity.findUnique.mockImplementation(({ where }: ById) =>
      Promise.resolve(
        where.id === 'cust'
          ? { ...persona('INDIVIDUAL'), userId: 'u-cust' }
          : { id: 'biz', type: 'OFFICE', userId: 'u-biz', user },
      ),
    );
    await expect(service.share('cust', 'biz', NOW)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses a business blocked either way', async () => {
    const { prisma, service } = setup();
    prisma.userBlock.findFirst.mockResolvedValue({ blockerUserId: 'u-biz' });
    await expect(service.share('cust', 'biz', NOW)).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('stops sharing: only its own live share', async () => {
    const { prisma, service } = setup();
    await service.revoke('cust', 'biz', NOW);
    expect(prisma.preferenceShare.updateMany).toHaveBeenCalledWith({
      where: {
        customerIdentityId: 'cust',
        businessIdentityId: 'biz',
        revokedAt: null,
      },
      data: { revokedAt: NOW },
    });
  });

  it('the consent sheet: what is shared and whether it is on', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findUnique.mockResolvedValue({
      sharedAt: NOW,
      revokedAt: NOW,
    });
    await expect(service.shareState('cust', 'biz')).resolves.toEqual({
      shared: false,
      sharedAt: null,
      alerts: [alert],
    });
  });

  it('settings lists the live shares with names', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findMany.mockResolvedValue([
      {
        sharedAt: NOW,
        business: {
          ...persona('OFFICE'),
          id: 'biz',
          individualData: null,
          officeData: { name: 'مكتب الندى', logoUrl: null },
        },
      },
    ]);
    await expect(service.shares('cust')).resolves.toEqual([
      {
        business: {
          id: 'biz',
          type: 'OFFICE',
          name: 'مكتب الندى',
          avatarUrl: null,
        },
        sharedAt: NOW,
      },
    ]);
    expect(prisma.preferenceShare.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { customerIdentityId: 'cust', revokedAt: null },
      }),
    );
  });
});

describe('PreferencesService (D1): shares a business received', () => {
  const sharing = {
    sharedAt: NOW,
    customer: { userId: 'u-cust' },
    business: { userId: 'u-biz' },
  };

  it('lists live, not ignored, not blocked shares, in the book or not', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findMany.mockResolvedValue([
      { sharedAt: NOW, customer: { ...persona('INDIVIDUAL'), id: 'cust' } },
    ]);
    prisma.alert.groupBy.mockResolvedValue([
      { identityId: 'cust', _count: { _all: 2 } },
    ]);
    await expect(service.received('biz')).resolves.toEqual([
      {
        customer: { id: 'cust', name: 'سارة', avatarUrl: null },
        sharedAt: NOW,
        clientId: null,
        alertsCount: 2,
      },
    ]);
    expect(prisma.preferenceShare.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: expect.objectContaining({
          businessIdentityId: 'biz',
          revokedAt: null,
          dismissedAt: null,
        }) as unknown,
      }),
    );
  });

  it('opens one customer before they are a client', async () => {
    const { prisma, service } = setup();
    prisma.preferenceShare.findFirst.mockResolvedValue(sharing);
    prisma.companyClient.findFirst.mockResolvedValue(null);
    await expect(service.receivedFrom('biz', 'cust')).resolves.toEqual({
      customer: { id: 'cust', name: 'سارة', avatarUrl: null },
      clientId: null,
      sharedAt: NOW,
      alerts: [alert],
    });
  });

  it('a stopped share is not found', async () => {
    const { prisma, service } = setup();
    await expect(service.receivedFrom('biz', 'cust')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.alert.findMany).not.toHaveBeenCalled();
  });

  it('ignoring hides it; sharing again shows it again', async () => {
    const { prisma, service } = setup();
    await service.dismiss('biz', 'cust', NOW);
    expect(prisma.preferenceShare.updateMany).toHaveBeenCalledWith({
      where: {
        customerIdentityId: 'cust',
        businessIdentityId: 'biz',
        revokedAt: null,
      },
      data: { dismissedAt: NOW },
    });
    prisma.preferenceShare.findUnique.mockResolvedValue({
      sharedAt: NOW,
      revokedAt: NOW,
    });
    await service.share('cust', 'biz', NOW);
    expect(prisma.preferenceShare.upsert).toHaveBeenCalledWith(
      expect.objectContaining({
        update: { sharedAt: NOW, revokedAt: null, dismissedAt: null },
      }),
    );
  });
});
