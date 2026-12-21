import { BadRequestException, ForbiddenException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import {
  AUDIENCE_PREVIEW_MAX,
  AudiencePreviewService,
} from '../audience/audience-preview.service';
import * as resolver from '../audience/story-audience.resolver';

const BIZ = 'biz-ident';
const persona = (name: string, avatarUrl: string | null = null) => ({
  id: `p-${name}`,
  type: 'INDIVIDUAL',
  useAccountPhone: true,
  contactPhone: null,
  individualData: { name, avatarUrl },
  companyData: null,
  officeData: null,
  user: {
    id: 'u',
    name: null,
    phone: null,
    email: null,
    isDisabled: false,
    isBlocked: false,
  },
});

function setup(type: string = 'OFFICE') {
  const prisma = {
    identity: { findUnique: jest.fn().mockResolvedValue({ type }) },
    companyClient: { findMany: jest.fn() },
    clientList: { findMany: jest.fn().mockResolvedValue([]) },
  };
  return {
    prisma,
    service: new AudiencePreviewService(prisma as unknown as PrismaService),
  };
}

describe('AudiencePreviewService (A5)', () => {
  afterEach(() => jest.restoreAllMocks());

  it('the same audience publish would write, with names from the book and why', async () => {
    const { prisma, service } = setup();
    const compute = jest
      .spyOn(resolver, 'computeStoryAudience')
      .mockResolvedValue({
        audience: 'SELECTED',
        spec: { mode: 'SELECTED', clientIds: ['c1'], listIds: ['l1'] },
        members: [
          { viewerIdentityId: 'p1', clientId: 'c1', reason: 'client' },
          { viewerIdentityId: 'p2', clientId: 'c2', reason: 'list:l1' },
          { viewerIdentityId: 'p3', clientId: 'c3', reason: 'list:l1' },
        ],
        excludedClientIds: ['c4'],
        externalClientIds: ['c5'],
      });
    prisma.companyClient.findMany.mockResolvedValue([
      {
        id: 'c1',
        name: 'x',
        internalName: 'أبو فهد',
        clientIdentity: persona('فهد'),
      },
      {
        id: 'c2',
        name: 'x',
        internalName: null,
        clientIdentity: persona('بدر', 'https://img/b.jpg'),
      },
      {
        id: 'c3',
        name: 'x',
        internalName: '  ',
        clientIdentity: persona('أحمد'),
      },
      {
        id: 'c4',
        name: 'x',
        internalName: null,
        clientIdentity: persona('سالم'),
      },
      {
        id: 'c5',
        name: 'منى (خارجي)',
        internalName: null,
        clientIdentity: null,
      },
    ]);
    prisma.clientList.findMany.mockResolvedValue([{ id: 'l1', name: 'VIP' }]);

    const choice = {
      mode: 'SELECTED' as const,
      clientIds: ['c1'],
      listIds: ['l1'],
    };
    const result = await service.preview(BIZ, choice);

    expect(compute).toHaveBeenCalledWith(prisma, BIZ, choice);
    // Names and lists only from this business
    expect(prisma.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          id: { in: ['c1', 'c2', 'c3', 'c4', 'c5'] },
          companyIdentityId: BIZ,
        },
      }),
    );
    expect(prisma.clientList.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { id: { in: ['l1'] }, businessIdentityId: BIZ },
      }),
    );
    expect(result.total).toBe(3);
    expect(result.sources).toEqual([
      { kind: 'client', count: 1 },
      { kind: 'list', listId: 'l1', name: 'VIP', count: 2 },
    ]);
    // By name; the business's internal name first
    expect(result.members.map((m) => m.name)).toEqual([
      'أبو فهد',
      'أحمد',
      'بدر',
    ]);
    expect(result.members[2]).toEqual({
      clientId: 'c2',
      name: 'بدر',
      avatarUrl: 'https://img/b.jpg',
      reason: { kind: 'list', listId: 'l1', name: 'VIP' },
    });
    expect(result.excluded).toEqual([
      { clientId: 'c4', name: 'سالم', avatarUrl: null },
    ]);
    expect(result.external).toEqual([
      { clientId: 'c5', name: 'منى (خارجي)', avatarUrl: null },
    ]);
    expect(result.more).toBe(0);
  });

  it('an empty audience is a preview of nobody, not an error', async () => {
    const { prisma, service } = setup();
    jest.spyOn(resolver, 'computeStoryAudience').mockResolvedValue({
      audience: 'ALL_CLIENTS',
      spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
      members: [],
      excludedClientIds: [],
      externalClientIds: [],
    });
    prisma.companyClient.findMany.mockResolvedValue([]);
    await expect(
      service.preview(BIZ, { mode: 'ALL_CLIENTS' }),
    ).resolves.toMatchObject({
      total: 0,
      members: [],
      sources: [],
    });
  });

  it(`lists at most ${AUDIENCE_PREVIEW_MAX} people; the total counts everyone`, async () => {
    const { prisma, service } = setup();
    const n = AUDIENCE_PREVIEW_MAX + 5;
    const members = Array.from({ length: n }, (_, i) => ({
      viewerIdentityId: `p${i}`,
      clientId: `c${i}`,
      reason: 'all',
    }));
    jest.spyOn(resolver, 'computeStoryAudience').mockResolvedValue({
      audience: 'ALL_CLIENTS',
      spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
      members,
      excludedClientIds: [],
      externalClientIds: [],
    });
    prisma.companyClient.findMany.mockResolvedValue([]);
    const result = await service.preview(BIZ, { mode: 'ALL_CLIENTS' });
    expect(result.total).toBe(n);
    expect(result.members).toHaveLength(AUDIENCE_PREVIEW_MAX);
    expect(result.more).toBe(5);
    expect(result.sources).toEqual([{ kind: 'all', count: n }]);
  });

  it('D2: people picked from the matches say so', async () => {
    const { prisma, service } = setup();
    jest.spyOn(resolver, 'computeStoryAudience').mockResolvedValue({
      audience: 'SELECTED',
      spec: { mode: 'SELECTED', clientIds: [], listIds: [] },
      members: [{ viewerIdentityId: 'p1', clientId: 'c1', reason: 'match' }],
      excludedClientIds: [],
      externalClientIds: [],
    });
    prisma.companyClient.findMany.mockResolvedValue([]);
    const result = await service.preview(BIZ, { mode: 'SELECTED' });
    expect(result.sources).toEqual([{ kind: 'match', count: 1 }]);
    expect(result.members[0].reason).toEqual({ kind: 'match' });
  });

  it('everyone has nothing to preview (400); not a business is 403', async () => {
    await expect(
      setup().service.preview(BIZ, { mode: 'EVERYONE' }),
    ).rejects.toThrow(BadRequestException);
    await expect(
      setup('INDIVIDUAL').service.preview(BIZ, { mode: 'ALL_CLIENTS' }),
    ).rejects.toThrow(ForbiddenException);
  });
});
