import { NotFoundException } from '@nestjs/common';

import {
  argOf,
  clientsHarness,
  entry,
  persona,
} from './company-clients.harness';

describe('CompanyClientsService: the book and its list', () => {
  const { prisma, service } = clientsHarness();

  it('only a company persona has a client list', async () => {
    prisma.identity.findUnique.mockResolvedValue({
      id: 'p',
      type: 'INDIVIDUAL',
      userId: 'u',
    });
    await expect(service.list('p', {})).rejects.toBeInstanceOf(
      NotFoundException,
    );
  });

  // Business Stories A3: offices get the book (the controller's
  // ClientBookGuard checks the flag before the service is reached)
  it('an office persona has a client list too', async () => {
    prisma.identity.findUnique.mockResolvedValue({
      id: 'of-1',
      type: 'OFFICE',
      userId: 'u-of',
    });
    prisma.companyClient.findMany.mockResolvedValue([]);
    await expect(service.list('of-1', {})).resolves.toMatchObject({
      items: [],
    });
  });

  it('lists only one list’s members when asked for a list', async () => {
    prisma.companyClient.findMany.mockResolvedValue([]);
    await service.list('co-1', { listId: 'l-1' });
    expect(prisma.companyClient.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: {
          companyIdentityId: 'co-1',
          listMemberships: { some: { listId: 'l-1' } },
        },
      }),
    );
  });

  describe('list', () => {
    const now = new Date('2026-12-02T10:00:00Z');
    beforeEach(() => {
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'a',
          clientIdentityId: 'p-a',
          clientIdentity: persona('p-a', 'أحمد'),
          createdAt: new Date('2026-12-01T09:00:00Z'),
        }),
        entry({
          id: 'b',
          name: 'خارجي',
          phone: '99887766',
          status: 'EXTERNAL',
        }),
        entry({
          id: 'c',
          clientIdentityId: 'p-c',
          clientIdentity: persona('p-c', 'سالم'),
          status: 'FEATURED',
          pinnedAt: new Date('2026-11-20'),
        }),
      ]);
      prisma.companyRequest.findMany.mockResolvedValue([
        {
          id: 'r1',
          clientIdentityId: 'p-a',
          status: 'PENDING',
          completedAt: null,
          createdAt: new Date('2026-11-30'),
        },
        {
          id: 'r2',
          clientIdentityId: 'p-c',
          status: 'ACCEPTED',
          completedAt: new Date('2026-11-25'),
          createdAt: new Date('2026-11-15'),
        },
      ]);
      prisma.companyInvoice.findMany.mockResolvedValue([
        {
          total: 100,
          createdAt: new Date('2026-11-29'),
          companyClientId: 'b',
          clientIdentityId: null,
        },
        {
          total: 250,
          createdAt: new Date('2026-11-26'),
          companyClientId: null,
          clientIdentityId: 'p-c',
        },
      ]);
    });

    it('counts the four cards (new = since the 1st in Kuwait)', async () => {
      const { stats } = await service.list('co-1', {}, now);
      expect(stats).toEqual({
        total: 3,
        newThisMonth: 1,
        withActiveRequests: 1,
        external: 1,
      });
    });

    it('puts pinned first, then by last dealing', async () => {
      const { items } = await service.list('co-1', {}, now);
      expect(items.map((i) => i.id)).toEqual(['c', 'a', 'b']);
      expect(items[0]).toMatchObject({
        pinned: true,
        invoicesCount: 1,
        invoicesTotal: 250,
        completedRequests: 1,
      });
      expect(items[1]).toMatchObject({
        name: 'أحمد',
        requestsCount: 1,
        activeRequests: 1,
        email: 'p-a@x.com',
      });
    });

    it('filters by status and searches name / phone / email', async () => {
      expect(
        (await service.list('co-1', { filter: 'external' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['b']);
      expect(
        (await service.list('co-1', { filter: 'featured' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['c']);
      expect(
        (await service.list('co-1', { search: '99887' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['b']);
      expect(
        (await service.list('co-1', { search: 'أحمد' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['a']);
    });

    it('sorts by date added for الأحدث / الأقدم (pinned still first)', async () => {
      expect(
        (await service.list('co-1', { sort: 'oldest' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['c', 'b', 'a']);
      expect(
        (await service.list('co-1', { sort: 'newest' }, now)).items.map(
          (i) => i.id,
        ),
      ).toEqual(['c', 'a', 'b']);
    });
  });

  describe('the invoice picker', () => {
    it('offers the list plus personas it dealt with, not blocked ones (filtered in the query)', async () => {
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'a',
          clientIdentityId: 'p-a',
          clientIdentity: persona('p-a', 'أحمد'),
        }),
      ]);
      // The dealt-with queries run first (in parallel with the list):
      // a request from p-b, an invoice to p-a; then the list's activity
      // …and the not-yet-added ones' activity («2 فاتورة · 3 طلبات»)
      prisma.companyRequest.findMany
        .mockResolvedValueOnce([{ clientIdentityId: 'p-b' }])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([
          {
            clientIdentityId: 'p-b',
            status: 'PENDING',
            completedAt: null,
            createdAt: new Date('2026-11-25'),
          },
        ]);
      prisma.companyInvoice.findMany
        .mockResolvedValueOnce([
          { clientIdentityId: 'p-a', createdAt: new Date('2026-11-20') },
        ])
        .mockResolvedValueOnce([])
        .mockResolvedValueOnce([]);
      prisma.identity.findMany.mockResolvedValue([persona('p-b', 'بدر')]);

      const items = await service.candidates('co-1', {});
      expect(items).toEqual([
        expect.objectContaining({
          clientId: 'a',
          identityId: 'p-a',
          inList: true,
          lastInvoiceAt: new Date('2026-11-20'),
        }),
        expect.objectContaining({
          clientId: null,
          identityId: 'p-b',
          inList: false,
          hasRequest: true,
          name: 'بدر',
          requestsCount: 1,
          invoicesCount: 0,
          lastDealtAt: new Date('2026-11-25'),
        }),
      ]);
      expect(
        argOf<{ where: { user: unknown } }>(prisma.identity.findMany).where
          .user,
      ).toMatchObject({ isDisabled: false, isBlocked: false });
    });
  });
});
