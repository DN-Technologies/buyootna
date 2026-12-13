import { ConflictException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { CompanyClientsService } from '../../company-clients/company-clients.service';
import { LeadsService } from '../leads/leads.service';

const actor = { userId: 'biz-user', identityId: 'biz' };
const LEAD = '22222222-2222-4222-8222-222222222222';

const persona = (id = 'cust', name = 'سارة') => ({
  id,
  type: 'INDIVIDUAL',
  useAccountPhone: true,
  contactPhone: null,
  individualData: { name, avatarUrl: null },
  companyData: null,
  officeData: null,
  user: {
    id: `${id}-user`,
    name: null,
    phone: null,
    email: null,
    isDisabled: false,
    isBlocked: false,
  },
});

const row = (over: Record<string, unknown> = {}) => ({
  id: LEAD,
  status: 'INTERESTED',
  propertyId: 'prop',
  createdAt: new Date('2026-12-08T10:00:00Z'),
  updatedAt: new Date('2026-12-08T11:00:00Z'),
  customer: persona(),
  firstStory: { id: 'story', publishedAt: new Date('2026-12-08T09:00:00Z') },
  ...over,
});

function setup() {
  const prisma = {
    userBlock: { findMany: jest.fn().mockResolvedValue([]) },
    lead: {
      findMany: jest.fn().mockResolvedValue([row()]),
      findFirst: jest.fn().mockResolvedValue({
        ...row(),
        activities: [
          {
            id: 'a1',
            from: null,
            to: 'INTERESTED',
            byUserId: null,
            sourceEventId: 'ev1',
            note: null,
            createdAt: new Date('2026-12-08T10:00:00Z'),
          },
          {
            id: 'a2',
            from: 'INTERESTED',
            to: 'CONVERSATION',
            byUserId: null,
            sourceEventId: 'ev2',
            note: null,
            createdAt: new Date('2026-12-08T10:30:00Z'),
          },
        ],
      }),
      groupBy: jest.fn().mockResolvedValue([
        { status: 'INTERESTED', _count: { _all: 3 } },
        { status: 'LOST', _count: { _all: 1 } },
      ]),
      update: jest.fn(),
    },
    storyEvent: {
      findMany: jest.fn().mockResolvedValue([
        { id: 'ev1', kind: 'INTERESTED' },
        { id: 'ev2', kind: 'DETAILS_REQUESTED' },
      ]),
    },
    property: {
      findMany: jest.fn().mockResolvedValue([
        {
          id: 'prop',
          type: 'SALE',
          category: 'APARTMENT',
          location: 'السالمية',
          images: ['a.jpg'],
          status: 'ACTIVE',
        },
      ]),
    },
    companyClient: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn().mockResolvedValue(null),
    },
  };
  const clients = { add: jest.fn().mockResolvedValue({ id: 'client-1' }) };
  const service = new LeadsService(
    prisma as unknown as PrismaService,
    clients as unknown as CompanyClientsService,
  );
  return { prisma, clients, service };
}

describe('LeadsService', () => {
  describe('list', () => {
    it('lists only the active profile’s own leads, with counts per stage', async () => {
      const { prisma, service } = setup();
      const res = await service.list(actor, {});
      expect(prisma.lead.findMany).toHaveBeenCalledWith(
        expect.objectContaining({ where: { businessIdentityId: 'biz' } }),
      );
      expect(prisma.lead.groupBy).toHaveBeenCalledWith(
        expect.objectContaining({ where: { businessIdentityId: 'biz' } }),
      );
      expect(res.counts).toEqual({ ALL: 4, INTERESTED: 3, LOST: 1 });
      expect(res.items[0]).toMatchObject({
        id: LEAD,
        status: 'INTERESTED',
        customer: { identityId: 'cust', name: 'سارة' },
        property: { id: 'prop', coverUrl: 'a.jpg', active: true },
        firstStory: { id: 'story' },
        clientId: null,
      });
      expect(res.nextCursor).toBeNull();
    });

    it('filters by stage and pages with a cursor', async () => {
      const { prisma, service } = setup();
      prisma.lead.findMany.mockResolvedValue([
        row({ id: 'l1' }),
        row({ id: 'l2' }),
        row({ id: 'l3' }),
      ]);
      const res = await service.list(actor, {
        status: 'INTERESTED',
        cursor: LEAD,
        limit: 2,
      });
      expect(prisma.lead.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { businessIdentityId: 'biz', status: 'INTERESTED' },
          cursor: { id: LEAD },
          skip: 1,
          take: 3,
        }),
      );
      expect(res.items).toHaveLength(2);
      expect(res.nextCursor).toBe('l2');
    });

    it('hides leads of accounts blocked either way', async () => {
      const { prisma, service } = setup();
      prisma.userBlock.findMany.mockResolvedValue([
        { blockerUserId: 'biz-user', blockedUserId: 'bad-user' },
      ]);
      await service.list(actor, {});
      expect(prisma.lead.findMany).toHaveBeenCalledWith(
        expect.objectContaining({
          where: {
            businessIdentityId: 'biz',
            customer: { userId: { notIn: ['bad-user'] } },
          },
        }),
      );
    });

    it('shows a deleted listing as none and the client-book entry when there is one', async () => {
      const { prisma, service } = setup();
      prisma.property.findMany.mockResolvedValue([]);
      prisma.companyClient.findMany.mockResolvedValue([
        { id: 'client-9', clientIdentityId: 'cust' },
      ]);
      const res = await service.list(actor, {});
      expect(res.items[0].property).toBeNull();
      expect(res.items[0].clientId).toBe('client-9');
    });
  });

  describe('detail', () => {
    it('gives the history with what caused each step', async () => {
      const { service } = setup();
      const res = await service.detail(actor, LEAD);
      expect(res.activities.map((a) => a.kind)).toEqual([
        'INTERESTED',
        'DETAILS_REQUESTED',
      ]);
    });

    it('404s on someone else’s lead', async () => {
      const { prisma, service } = setup();
      prisma.lead.findFirst.mockResolvedValue(null);
      await expect(service.detail(actor, LEAD)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(prisma.lead.findFirst).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: LEAD, businessIdentityId: 'biz' },
        }),
      );
    });
  });

  describe('setStatus', () => {
    it('records who moved it and why', async () => {
      const { prisma, service } = setup();
      await service.setStatus(actor, LEAD, {
        status: 'LOST',
        note: '  اشترى من غيرنا ',
      });
      expect(prisma.lead.update).toHaveBeenCalledWith({
        where: { id: LEAD },
        data: {
          status: 'LOST',
          activities: {
            create: {
              from: 'INTERESTED',
              to: 'LOST',
              byUserId: 'biz-user',
              note: 'اشترى من غيرنا',
            },
          },
        },
      });
    });

    it('writes nothing when the stage is the same and there is no note', async () => {
      const { prisma, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({
        ...(await prisma.lead.findFirst()),
        status: 'QUALIFIED',
      });
      await service.setStatus(actor, LEAD, { status: 'QUALIFIED' });
      expect(prisma.lead.update).not.toHaveBeenCalled();
    });

    it('may take a lead out of LOST (a person decides)', async () => {
      const { prisma, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({
        ...(await prisma.lead.findFirst()),
        status: 'LOST',
      });
      await service.setStatus(actor, LEAD, { status: 'QUALIFIED' });
      const [[update]] = prisma.lead.update.mock.calls as [
        [{ data: { status: string } }],
      ];
      expect(update.data.status).toBe('QUALIFIED');
    });

    it('404s on someone else’s lead', async () => {
      const { prisma, service } = setup();
      prisma.lead.findFirst.mockResolvedValue(null);
      await expect(
        service.setStatus(actor, LEAD, { status: 'CONVERTED' }),
      ).rejects.toBeInstanceOf(NotFoundException);
      expect(prisma.lead.update).not.toHaveBeenCalled();
    });
  });

  describe('addToClients', () => {
    it('adds the customer through the client book’s own add', async () => {
      const { prisma, clients, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({ customerIdentityId: 'cust' });
      const res = await service.addToClients(actor, LEAD);
      expect(clients.add).toHaveBeenCalledWith('biz', { identityId: 'cust' });
      expect(res).toEqual({ clientId: 'client-1' });
    });

    it('is repeat-safe', async () => {
      const { prisma, clients, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({ customerIdentityId: 'cust' });
      prisma.companyClient.findFirst.mockResolvedValue({ id: 'client-9' });
      expect(await service.addToClients(actor, LEAD)).toEqual({
        clientId: 'client-9',
      });
      expect(clients.add).not.toHaveBeenCalled();
    });

    it('answers the same when added in parallel', async () => {
      const { prisma, clients, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({ customerIdentityId: 'cust' });
      prisma.companyClient.findFirst
        .mockResolvedValueOnce(null)
        .mockResolvedValueOnce({ id: 'client-7' });
      clients.add.mockRejectedValue(new ConflictException('dup'));
      expect(await service.addToClients(actor, LEAD)).toEqual({
        clientId: 'client-7',
      });
    });

    it('passes the book’s refusals on', async () => {
      const { prisma, clients, service } = setup();
      prisma.lead.findFirst.mockResolvedValue({ customerIdentityId: 'cust' });
      clients.add.mockRejectedValue(new NotFoundException('العميل غير موجود'));
      await expect(service.addToClients(actor, LEAD)).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('404s on someone else’s lead', async () => {
      const { prisma, clients, service } = setup();
      prisma.lead.findFirst.mockResolvedValue(null);
      await expect(service.addToClients(actor, LEAD)).rejects.toBeInstanceOf(
        NotFoundException,
      );
      expect(clients.add).not.toHaveBeenCalled();
    });
  });
});
