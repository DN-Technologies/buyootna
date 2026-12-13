import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import {
  ClientListsService,
  MAX_CLIENT_LISTS,
} from '../client-lists/client-lists.service';

const row = (over: Record<string, unknown> = {}) => ({
  id: 'l-1',
  name: 'VIP',
  kind: 'VIP',
  color: null,
  createdAt: new Date('2026-12-08T10:00:00Z'),
  _count: { members: 2 },
  ...over,
});

const unique = () =>
  new Prisma.PrismaClientKnownRequestError('dup', {
    code: 'P2002',
    clientVersion: 'x',
  });

function setup() {
  const prisma = {
    clientList: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue({ id: 'l-1' }),
      findUniqueOrThrow: jest.fn().mockResolvedValue(row()),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue(row()),
      update: jest.fn().mockResolvedValue(row()),
      delete: jest.fn().mockResolvedValue(row()),
    },
    clientListMember: {
      findMany: jest.fn().mockResolvedValue([]),
      createMany: jest.fn().mockResolvedValue({ count: 0 }),
      deleteMany: jest.fn().mockResolvedValue({ count: 0 }),
    },
    companyClient: {
      count: jest.fn().mockResolvedValue(0),
      findFirst: jest.fn().mockResolvedValue({ id: 'c-1' }),
    },
  };
  const companyOf = jest.fn().mockResolvedValue({ id: 'biz', type: 'OFFICE' });
  const service = new ClientListsService(
    prisma as unknown as PrismaService,
    { companyOf } as unknown as CompanyClientsService,
  );
  return { prisma, companyOf, service };
}

describe('ClientListsService (Business Stories A3)', () => {
  it('lists the business’s lists and the suggestions it hasn’t made', async () => {
    const { prisma, service } = setup();
    prisma.clientList.findMany.mockResolvedValue([
      row(),
      row({ id: 'l-2', name: 'مشترو الفروانية', kind: 'CUSTOM' }),
    ]);
    const out = await service.lists('biz');
    expect(prisma.clientList.findMany).toHaveBeenCalledWith(
      expect.objectContaining({ where: { businessIdentityId: 'biz' } }),
    );
    expect(out.lists.map((l) => [l.name, l.memberCount])).toEqual([
      ['VIP', 2],
      ['مشترو الفروانية', 2],
    ]);
    expect(out.lists[0]).not.toHaveProperty('hasClient');
    expect(out.suggestions.map((s) => s.kind)).toEqual([
      'INVESTORS',
      'READY_TO_BUY',
      'RENTAL',
      'NEW_LEADS',
    ]);
  });

  it('marks the lists one client is in, after checking the client is the business’s', async () => {
    const { prisma, service } = setup();
    prisma.clientList.findMany.mockResolvedValue([
      row(),
      row({ id: 'l-2', name: 'مستثمرون', kind: 'INVESTORS' }),
    ]);
    prisma.clientListMember.findMany.mockResolvedValue([{ listId: 'l-2' }]);
    const out = await service.lists('biz', 'c-1');
    expect(prisma.companyClient.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'c-1', companyIdentityId: 'biz' },
      }),
    );
    expect(out.lists.map((l) => l.hasClient)).toEqual([false, true]);
  });

  it('answers 404 for another business’s client', async () => {
    const { prisma, service } = setup();
    prisma.companyClient.findFirst.mockResolvedValue(null);
    await expect(service.lists('biz', 'other')).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  it('refuses a duplicate name with 409', async () => {
    const { prisma, service } = setup();
    prisma.clientList.create.mockRejectedValue(unique());
    await expect(service.create('biz', { name: 'VIP' })).rejects.toBeInstanceOf(
      ConflictException,
    );
  });

  it('refuses more than the maximum number of lists', async () => {
    const { prisma, service } = setup();
    prisma.clientList.count.mockResolvedValue(MAX_CLIENT_LISTS);
    await expect(
      service.create('biz', { name: 'جديدة' }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(prisma.clientList.create).not.toHaveBeenCalled();
  });

  it('only finds the business’s own list (404 otherwise)', async () => {
    const { prisma, service } = setup();
    prisma.clientList.findFirst.mockResolvedValue(null);
    await expect(service.remove('biz', 'l-x')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.clientList.findFirst).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: 'l-x', businessIdentityId: 'biz' },
      }),
    );
    expect(prisma.clientList.delete).not.toHaveBeenCalled();
  });

  it('adds only the business’s own clients, once each, keeping existing members', async () => {
    const { prisma, service } = setup();
    prisma.companyClient.count.mockResolvedValue(2);
    await service.addMembers('biz', 'l-1', ['c-1', 'c-2', 'c-1']);
    expect(prisma.companyClient.count).toHaveBeenCalledWith({
      where: { id: { in: ['c-1', 'c-2'] }, companyIdentityId: 'biz' },
    });
    expect(prisma.clientListMember.createMany).toHaveBeenCalledWith({
      data: [
        { listId: 'l-1', clientId: 'c-1' },
        { listId: 'l-1', clientId: 'c-2' },
      ],
      skipDuplicates: true,
    });
  });

  it('refuses the whole batch when one client isn’t the business’s', async () => {
    const { prisma, service } = setup();
    prisma.companyClient.count.mockResolvedValue(1);
    await expect(
      service.addMembers('biz', 'l-1', ['c-1', 'foreign']),
    ).rejects.toBeInstanceOf(NotFoundException);
    expect(prisma.clientListMember.createMany).not.toHaveBeenCalled();
  });

  it('removes members only from that list', async () => {
    const { prisma, service } = setup();
    await service.removeMembers('biz', 'l-1', ['c-1']);
    expect(prisma.clientListMember.deleteMany).toHaveBeenCalledWith({
      where: { listId: 'l-1', clientId: { in: ['c-1'] } },
    });
  });
});
