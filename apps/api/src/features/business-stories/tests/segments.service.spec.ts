import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import * as resolver from '../audience/story-audience.resolver';
import * as loader from '../segments/segment-clients';
import { MAX_SEGMENTS, SegmentsService } from '../segments/segments.service';

const RULES = { op: 'ALL', conditions: [{ field: 'intent', value: 'SALE' }] };
const row = {
  id: 's1',
  name: 'مشترون',
  rules: RULES,
  updatedAt: new Date('2026-12-18T10:00:00.000Z'),
};

function setup() {
  const prisma = {
    audienceSegment: {
      findMany: jest.fn().mockResolvedValue([row]),
      findFirst: jest.fn().mockResolvedValue(row),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: 's1' }),
      update: jest.fn().mockResolvedValue(row),
      delete: jest.fn().mockResolvedValue(row),
    },
  };
  const clients = { companyOf: jest.fn().mockResolvedValue({ id: 'biz' }) };
  return {
    prisma,
    clients,
    service: new SegmentsService(
      prisma as unknown as PrismaService,
      clients as unknown as CompanyClientsService,
    ),
  };
}

describe('SegmentsService (A2)', () => {
  let ids: jest.SpyInstance;
  let compute: jest.SpyInstance;
  beforeEach(() => {
    ids = jest
      .spyOn(loader, 'segmentClientIds')
      .mockResolvedValue([['c1', 'c2']]);
    compute = jest.spyOn(resolver, 'computeStoryAudience').mockResolvedValue({
      members: [{ clientId: 'c1' }],
      externalClientIds: ['c2'],
    } as never);
  });
  afterEach(() => {
    ids.mockRestore();
    compute.mockRestore();
  });

  it('counts who a story would reach, as publish does', async () => {
    const { service } = setup();
    await expect(service.count('biz', RULES)).resolves.toEqual({
      count: 1,
      outsideApp: 1,
    });
    expect(compute).toHaveBeenCalledWith(expect.anything(), 'biz', {
      mode: 'SELECTED',
      clientIds: ['c1', 'c2'],
    });
  });

  it('no client matches: 0 without asking the resolver', async () => {
    const { service } = setup();
    ids.mockResolvedValue([[]]);
    await expect(service.count('biz', RULES)).resolves.toEqual({
      count: 0,
      outsideApp: 0,
    });
    expect(compute).not.toHaveBeenCalled();
  });

  it('refuses bad rules before reading anything', async () => {
    const { service } = setup();
    await expect(
      service.count('biz', { op: 'ALL', conditions: [] }),
    ).rejects.toBeInstanceOf(BadRequestException);
    expect(ids).not.toHaveBeenCalled();
  });

  it('saves the checked rules, not what was sent', async () => {
    const { prisma, service } = setup();
    await service.create('biz', {
      name: 'مشترون',
      rules: {
        op: 'ALL',
        conditions: [{ field: 'intent', value: 'SALE', extra: 1 }],
      },
    });
    expect(prisma.audienceSegment.create).toHaveBeenCalledWith({
      data: { businessIdentityId: 'biz', name: 'مشترون', rules: RULES },
      select: { id: true },
    });
  });

  it(`at most ${MAX_SEGMENTS}`, async () => {
    const { prisma, service } = setup();
    prisma.audienceSegment.count.mockResolvedValue(MAX_SEGMENTS);
    await expect(
      service.create('biz', { name: 'x', rules: RULES }),
    ).rejects.toBeInstanceOf(BadRequestException);
  });

  it('a name it already uses is 409', async () => {
    const { prisma, service } = setup();
    prisma.audienceSegment.create.mockRejectedValue(
      new Prisma.PrismaClientKnownRequestError('dup', {
        code: 'P2002',
        clientVersion: 'x',
      }),
    );
    await expect(
      service.create('biz', { name: 'x', rules: RULES }),
    ).rejects.toBeInstanceOf(ConflictException);
  });

  it("another business's segment is 404", async () => {
    const { prisma, service } = setup();
    prisma.audienceSegment.findFirst.mockResolvedValue(null);
    await expect(service.remove('biz', 's9')).rejects.toBeInstanceOf(
      NotFoundException,
    );
    expect(prisma.audienceSegment.findFirst).toHaveBeenCalledWith({
      where: { id: 's9', businessIdentityId: 'biz' },
    });
    expect(prisma.audienceSegment.delete).not.toHaveBeenCalled();
  });

  it('lists each with its reach', async () => {
    const { service } = setup();
    await expect(service.list('biz')).resolves.toEqual([
      {
        id: 's1',
        name: 'مشترون',
        rules: RULES,
        count: 1,
        updatedAt: row.updatedAt,
      },
    ]);
  });
});
