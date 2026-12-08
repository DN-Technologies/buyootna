import {
  BadRequestException,
  ConflictException,
  NotFoundException,
} from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../company-clients.service';

// «قائمة العملاء» (owner, Figma 11057-11191; decisions Q3-Q20)

// A mock's argument, typed (no `any` in assertions)
const argOf = <T = Record<string, unknown>>(
  mock: jest.Mock,
  call = 0,
  index = 0,
) => (mock.mock.calls as unknown[][])[call][index] as T;

describe('CompanyClientsService', () => {
  const persona = (id: string, name: string) => ({
    id,
    type: 'INDIVIDUAL',
    useAccountPhone: true,
    contactPhone: null,
    individualData: { name, avatarUrl: null },
    companyData: null,
    officeData: null,
    user: {
      id: `u-${id}`,
      name: null,
      phone: '99001122',
      email: `${id}@x.com`,
      isDisabled: false,
      isBlocked: false,
    },
  });
  const entry = (over: Record<string, unknown>) => ({
    id: 'cc-1',
    companyIdentityId: 'co-1',
    clientIdentityId: null,
    clientIdentity: null,
    name: 'عميل',
    phone: null,
    email: null,
    internalName: null,
    color: null,
    status: 'ACTIVE',
    pinnedAt: null,
    createdAt: new Date('2026-11-10T10:00:00Z'),
    updatedAt: new Date(),
    ...over,
  });

  const prisma = {
    identity: {
      findUnique: jest.fn(),
      findFirst: jest.fn(),
      findMany: jest.fn(),
    },
    companyClient: {
      findMany: jest.fn(),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    companyClientNote: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
      create: jest.fn(),
      update: jest.fn(),
      delete: jest.fn(),
    },
    companyRequest: {
      findMany: jest.fn().mockResolvedValue([]),
      findFirst: jest.fn(),
    },
    companyInvoice: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const service = new CompanyClientsService(prisma as unknown as PrismaService);

  beforeEach(() => {
    jest.clearAllMocks();
    prisma.identity.findUnique.mockResolvedValue({
      id: 'co-1',
      type: 'COMPANY',
      userId: 'u-co',
    });
    prisma.companyRequest.findMany.mockResolvedValue([]);
    prisma.companyInvoice.findMany.mockResolvedValue([]);
    prisma.companyClientNote.findMany.mockResolvedValue([]);
  });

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

  describe('add', () => {
    it('adds a persona the company dealt with', async () => {
      prisma.companyRequest.findMany.mockResolvedValueOnce([
        { clientIdentityId: 'p-a' },
      ]);
      prisma.companyInvoice.findMany.mockResolvedValueOnce([]);
      prisma.identity.findFirst.mockResolvedValue(persona('p-a', 'أحمد'));
      prisma.companyClient.create.mockResolvedValue({ id: 'new' });
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'new',
          clientIdentityId: 'p-a',
          clientIdentity: persona('p-a', 'أحمد'),
        }),
      ]);
      const row = await service.add('co-1', { identityId: 'p-a' });
      expect(prisma.companyClient.create).toHaveBeenCalledWith({
        data: {
          companyIdentityId: 'co-1',
          clientIdentityId: 'p-a',
          name: 'أحمد',
        },
      });
      expect(row).toMatchObject({ id: 'new', name: 'أحمد', status: 'ACTIVE' });
    });

    it('refuses a persona it never dealt with', async () => {
      await expect(
        service.add('co-1', { identityId: 'stranger' }),
      ).rejects.toThrow('يمكن إضافة العملاء الذين تعاملت معهم فقط');
    });

    it('refuses a persona already in the list', async () => {
      prisma.companyRequest.findMany.mockResolvedValueOnce([
        { clientIdentityId: 'p-a' },
      ]);
      prisma.identity.findFirst.mockResolvedValue(persona('p-a', 'أحمد'));
      prisma.companyClient.create.mockRejectedValue(
        new Prisma.PrismaClientKnownRequestError('dup', {
          code: 'P2002',
          clientVersion: 'x',
        }),
      );
      await expect(
        service.add('co-1', { identityId: 'p-a' }),
      ).rejects.toBeInstanceOf(ConflictException);
    });

    it('adds an outside client «خارج التطبيق» with a phone or email, once', async () => {
      prisma.companyClient.findFirst.mockResolvedValueOnce(null);
      prisma.companyClient.create.mockResolvedValue({ id: 'ext' });
      prisma.companyClient.findMany.mockResolvedValue([
        entry({
          id: 'ext',
          name: 'ابراهيم',
          phone: '99887766',
          status: 'EXTERNAL',
        }),
      ]);
      await service.add('co-1', { name: 'ابراهيم', phone: '99887766' });
      expect(
        argOf<{ data: unknown }>(prisma.companyClient.create).data,
      ).toMatchObject({
        name: 'ابراهيم',
        phone: '99887766',
        status: 'EXTERNAL',
      });

      prisma.companyClient.findFirst.mockResolvedValueOnce({ id: 'ext' });
      await expect(
        service.add('co-1', { name: 'ابراهيم', phone: '99887766' }),
      ).rejects.toBeInstanceOf(ConflictException);
      await expect(service.add('co-1', { name: 'ابراهيم' })).rejects.toThrow(
        'أدخل رقم الهاتف أو البريد الالكتروني',
      );
      await expect(
        service.add('co-1', { name: 'ابراهيم', email: 'bad' }),
      ).rejects.toThrow('البريد الالكتروني غير صحيح');
    });
  });

  describe('privacy and the row menu', () => {
    it("another company's entry reads as not found", async () => {
      prisma.companyClient.findFirst.mockResolvedValue(null);
      await expect(
        service.update('co-1', 'cc-x', { pinned: true }),
      ).rejects.toBeInstanceOf(NotFoundException);
      await expect(service.remove('co-1', 'cc-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
      await expect(service.get('co-1', 'cc-x')).rejects.toBeInstanceOf(
        NotFoundException,
      );
    });

    it('sets the internal name, colour, status and pin; empty name clears it', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      prisma.companyClient.findMany.mockResolvedValue([entry({})]);
      await service.update('co-1', 'cc-1', {
        internalName: 'محمد مشروع السالمية',
        color: '#D12121',
        status: 'FEATURED',
        pinned: true,
      });
      const { data } = argOf<{ data: Record<string, unknown> }>(
        prisma.companyClient.update,
      );
      expect(data).toMatchObject({
        internalName: 'محمد مشروع السالمية',
        color: '#D12121',
        status: 'FEATURED',
      });
      expect(data.pinnedAt).toBeInstanceOf(Date);

      await service.update('co-1', 'cc-1', { internalName: '', pinned: false });
      expect(
        argOf<{ data: unknown }>(prisma.companyClient.update, 1).data,
      ).toEqual({
        internalName: null,
        pinnedAt: null,
      });
    });

    it('removing deletes only the entry (notes cascade; invoices stay by SetNull)', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      await service.remove('co-1', 'cc-1');
      expect(prisma.companyClient.delete).toHaveBeenCalledWith({
        where: { id: 'cc-1' },
      });
    });
  });

  describe('notes', () => {
    it('adds a note, about one of the client’s requests only', async () => {
      prisma.companyClient.findFirst.mockResolvedValue(
        entry({ clientIdentityId: 'p-a' }),
      );
      prisma.companyRequest.findFirst.mockResolvedValueOnce({ id: 'req-1' });
      await service.addNote('co-1', 'cc-1', {
        title: 'طلب جديد',
        body: 'تفاصيل',
        requestId: 'req-1',
      });
      expect(prisma.companyClientNote.create).toHaveBeenCalledWith({
        data: {
          companyClientId: 'cc-1',
          title: 'طلب جديد',
          body: 'تفاصيل',
          requestId: 'req-1',
        },
      });

      prisma.companyRequest.findFirst.mockResolvedValueOnce(null);
      await expect(
        service.addNote('co-1', 'cc-1', {
          title: 'x',
          body: 'y',
          requestId: 'req-other',
        }),
      ).rejects.toBeInstanceOf(BadRequestException);
    });

    it("can't touch a note of another client", async () => {
      prisma.companyClient.findFirst.mockResolvedValue(entry({}));
      prisma.companyClientNote.findFirst.mockResolvedValue(null);
      await expect(
        service.removeNote('co-1', 'cc-1', 'n-x'),
      ).rejects.toBeInstanceOf(NotFoundException);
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
