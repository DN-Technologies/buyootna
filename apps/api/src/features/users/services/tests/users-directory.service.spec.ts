import { Test, TestingModule } from '@nestjs/testing';
import {
  UsersDirectoryService,
  sortCompanyCards,
} from '../users-directory.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { ProviderCardsService } from '../provider-cards.service';
import { IdentityStatsService } from '../../../../core/trust-signals/identity-stats.service';

// The subscription gate has its own spec; here every company is subscribed
jest.mock(
  'src/features/company-subscriptions/company-subscription.rules',
  () => ({
    ...jest.requireActual(
      'src/features/company-subscriptions/company-subscription.rules',
    ),
    assertActiveCompanySubscription: jest.fn().mockResolvedValue(undefined),
    hasActiveCompanySubscription: jest.fn().mockResolvedValue(true),
    grantTrialIfNew: jest.fn().mockResolvedValue(undefined),
  }),
);

describe('UsersDirectoryService', () => {
  let service: UsersDirectoryService;
  const prisma = {
    identity: { findMany: jest.fn(), count: jest.fn(), findFirst: jest.fn() },
    companyService: { findMany: jest.fn().mockResolvedValue([]) },
  };
  const identityStats = {
    getOne: jest.fn().mockResolvedValue({
      rating: 0,
      reviewsCount: 0,
      soldCount: 0,
      presence: { isOnline: false, lastSeenAt: null },
    }),
    getResponseTime: jest.fn().mockResolvedValue(null),
    getStats: jest.fn().mockResolvedValue(new Map()),
  };
  const providerCards = { formatCompanyCards: jest.fn() };

  beforeEach(async () => {
    jest.clearAllMocks();
    const module: TestingModule = await Test.createTestingModule({
      providers: [
        UsersDirectoryService,
        { provide: ProviderCardsService, useValue: providerCards },
        { provide: PrismaService, useValue: prisma },
        { provide: IdentityStatsService, useValue: identityStats },
      ],
    }).compile();

    service = module.get<UsersDirectoryService>(UsersDirectoryService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  const card = (id: string, rating: number, projects: number, reviews = 1) =>
    ({
      id,
      rating,
      reviewsCount: reviews,
      projectsCount: String(projects),
    }) as never;

  describe('findCompanies sort', () => {
    // Owner: «الكل» shows verified companies first, then the highest rated
    it('the default («الكل») is verified first, then the highest rated, paged in that order', async () => {
      // Newest first, as the database returns them
      prisma.identity.findMany.mockImplementation(
        (args: { select?: unknown; where: { id?: { in: string[] } } }) =>
          Promise.resolve(
            args.select
              ? [
                  { id: 'new-unverified', companyData: { isVerified: false } },
                  { id: 'verified-unrated', companyData: { isVerified: true } },
                  { id: 'verified-4', companyData: { isVerified: true } },
                ]
              : (args.where.id?.in ?? []).map((id) => ({ id })).reverse(),
          ),
      );
      identityStats.getStats.mockResolvedValue(
        new Map([
          ['new-unverified', { rating: 5, reviewsCount: 3 }],
          ['verified-unrated', { rating: 0, reviewsCount: 0 }],
          ['verified-4', { rating: 4, reviewsCount: 2 }],
        ]),
      );
      providerCards.formatCompanyCards.mockImplementation(
        (ids: { id: string }[]) =>
          Promise.resolve(ids.map((i) => card(i.id, 0, 0))),
      );

      const first = await service.findCompanies({ page: 1, limit: 2 });
      expect(first.data.map((c) => c.id)).toEqual([
        'verified-4',
        'verified-unrated',
      ]);
      expect(first.meta).toMatchObject({ total: 3, hasNextPage: true });

      const second = await service.findCompanies({ page: 2, limit: 2 });
      expect(second.data.map((c) => c.id)).toEqual(['new-unverified']);

      prisma.identity.findMany.mockReset();
      identityStats.getStats.mockResolvedValue(new Map());
      providerCards.formatCompanyCards.mockReset();
    });

    it('RATING_DESC sorts every match, then pages', async () => {
      prisma.identity.findMany.mockResolvedValue([]);
      providerCards.formatCompanyCards.mockResolvedValue([
        card('a', 3, 0),
        card('b', 5, 0),
        card('c', 4, 0),
      ]);

      const res = await service.findCompanies({
        sort: 'RATING_DESC',
        page: 1,
        limit: 2,
      });

      const [findArgs] = prisma.identity.findMany.mock.calls[0] as [object];
      expect(findArgs).not.toHaveProperty('skip');
      expect(res.data.map((c) => c.id)).toEqual(['b', 'c']);
      expect(res.meta).toMatchObject({ total: 3, hasNextPage: true });
    });
  });

  describe('search filters', () => {
    const companyWhere = () =>
      (
        prisma.identity.findMany.mock.calls[0] as [
          { where: { companyData: Record<string, unknown> } },
        ]
      )[0].where.companyData;

    it('narrows companies by specialty and by where they are or work', async () => {
      prisma.identity.findMany.mockResolvedValue([]);
      prisma.identity.count.mockResolvedValue(0);
      providerCards.formatCompanyCards.mockResolvedValue([]);

      await service.findCompanies({
        specialty: 'مكتب هندسي, التكييف',
        location: 'حولي',
      });

      expect(companyWhere().AND).toEqual([
        { specialty: { in: ['مكتب هندسي', 'التكييف'] } },
        {
          OR: [
            { hqLocation: { contains: 'حولي', mode: 'insensitive' } },
            { serviceAreas: { contains: 'حولي', mode: 'insensitive' } },
            // A company serving all of Kuwait is in حولي too
            { serviceAreas: { contains: 'جميع مناطق الكويت' } },
          ],
        },
      ]);
    });

    it('leaves companies unnarrowed without those filters', async () => {
      prisma.identity.findMany.mockResolvedValue([]);
      prisma.identity.count.mockResolvedValue(0);
      providerCards.formatCompanyCards.mockResolvedValue([]);

      await service.findCompanies({});

      expect(companyWhere()).not.toHaveProperty('AND');
    });
  });

  describe('sortCompanyCards', () => {
    const cards = [card('a', 4, 2, 1), card('b', 4, 9, 5), card('c', 2, 5)];

    it('RATING_ASC / RATING_DESC break rating ties by review count', () => {
      expect(sortCompanyCards(cards, 'RATING_DESC').map((c) => c.id)).toEqual([
        'b',
        'a',
        'c',
      ]);
      expect(sortCompanyCards(cards, 'RATING_ASC').map((c) => c.id)).toEqual([
        'c',
        'a',
        'b',
      ]);
    });

    it('PROJECTS_DESC orders by numeric project count', () => {
      expect(sortCompanyCards(cards, 'PROJECTS_DESC').map((c) => c.id)).toEqual(
        ['b', 'c', 'a'],
      );
    });

    it('NEWEST keeps the incoming order', () => {
      expect(sortCompanyCards(cards, 'NEWEST')).toBe(cards);
    });
  });

  describe('findCompanyDetails gallery', () => {
    it('returns every photo of each project for the full-screen viewer', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'c1',
        userId: 'u1',
        type: 'COMPANY',
        useAccountPhone: true,
        contactPhone: null,
        user: { phone: '99990000' },
        companyData: {
          name: 'شركة',
          services: null,
          logoUrl: null,
          isVerified: false,
          about: null,
          hqLocation: null,
          serviceAreas: null,
        },
        properties: [],
        projects: [
          {
            id: 'p1',
            title: 'فيلا',
            description: null,
            images: ['https://cdn/a.jpg', 'https://cdn/b.jpg'],
            createdAt: new Date('2026-09-01'),
          },
        ],
      });

      const res = await service.findCompanyDetails('c1');

      expect(res.projects[0]).toMatchObject({
        imageUrl: 'https://cdn/a.jpg',
        images: ['https://cdn/a.jpg', 'https://cdn/b.jpg'],
      });
    });

    // QA: the ads in المعرض showed «LAND» / «APARTMENT»
    it("names an ad's category in Arabic («أرض», not «LAND»)", async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'c1',
        userId: 'u1',
        type: 'COMPANY',
        useAccountPhone: true,
        contactPhone: null,
        user: { phone: '99990000' },
        companyData: {
          name: 'شركة',
          services: null,
          logoUrl: null,
          isVerified: false,
          about: null,
          hqLocation: null,
          serviceAreas: null,
        },
        projects: [],
        properties: [
          {
            id: 'ad1',
            category: 'LAND',
            location: 'الجهراء - جواخير الجهراء',
            images: [],
            createdAt: new Date('2026-09-01'),
          },
          {
            id: 'ad2',
            category: 'APARTMENT',
            location: 'حولي',
            images: [],
            createdAt: new Date('2026-09-01'),
          },
        ],
      });

      const res = await service.findCompanyDetails('c1');

      expect(res.projects[0]).toMatchObject({
        title: 'أرض - الجهراء - جواخير الجهراء',
        category: 'أرض',
      });
      expect(res.projects[1]).toMatchObject({
        title: 'شقة - حولي',
        category: 'شقة',
      });
    });

    it('a hidden service («اخفاء الخدمة») shows no services on the profile', async () => {
      prisma.identity.findFirst.mockResolvedValue({
        id: 'c1',
        userId: 'u1',
        type: 'COMPANY',
        useAccountPhone: true,
        contactPhone: null,
        user: { phone: '99990000' },
        companyData: {
          name: 'شركة',
          services: 'مخطط معماري، تصميم الواجهات',
          servicesHidden: true,
          logoUrl: null,
          isVerified: false,
          about: null,
          hqLocation: null,
          serviceAreas: null,
        },
        properties: [],
        projects: [],
      });
      const res = await service.findCompanyDetails('c1');
      expect(res.services).toEqual([]);
    });

    // Owner: the address opens the map at the company
    it("returns the address's map point, or null without one", async () => {
      const base = {
        id: 'c1',
        userId: 'u1',
        type: 'COMPANY',
        useAccountPhone: true,
        contactPhone: null,
        user: { phone: '99990000' },
        properties: [],
        projects: [],
      };
      const companyData = {
        name: 'شركة',
        services: null,
        logoUrl: null,
        isVerified: false,
        about: null,
        hqLocation: 'الشرق، قطعة 5',
        serviceAreas: null,
      };
      prisma.identity.findFirst.mockResolvedValue({
        ...base,
        companyData: { ...companyData, latitude: 29.37, longitude: 47.98 },
      });
      expect(await service.findCompanyDetails('c1')).toMatchObject({
        location: 'الشرق، قطعة 5',
        latitude: 29.37,
        longitude: 47.98,
      });

      prisma.identity.findFirst.mockResolvedValue({ ...base, companyData });
      expect(await service.findCompanyDetails('c1')).toMatchObject({
        latitude: null,
        longitude: null,
      });
    });

    it('asks only for visible projects (a hidden one stays off the public profile)', async () => {
      prisma.identity.findFirst.mockResolvedValue(null);
      await service.findCompanyDetails('c1').catch(() => undefined);
      const args = prisma.identity.findFirst.mock.calls[0][0] as {
        include: { projects: { where: unknown } };
      };
      expect(args.include.projects.where).toEqual({ isHidden: false });
    });
  });

  // The website's shared profile page shows only what the directory lists
  // Owner QA: each service has its own «الوصف», and clients read it
  it("findCompanyDetails shows a service's own description", async () => {
    prisma.identity.findFirst.mockResolvedValue({
      id: 'c1',
      userId: 'u1',
      type: 'COMPANY',
      user: { phone: null },
      companyData: { name: 'شركة', services: 'تشطيب شقة، إشراف، تجديد غرفة' },
      projects: [],
      properties: [],
    });
    prisma.companyService.findMany.mockResolvedValueOnce([
      { type: 'تشطيب شقة', title: null, description: 'خلال شهرين' },
      { type: 'اخرى', title: 'إشراف', description: 'زيارة أسبوعية' },
      { type: 'تجديد غرفة', title: null, description: null },
    ]);

    const res = await service.findCompanyDetails('c1');

    expect(res.services.map((s) => s.description)).toEqual([
      'خلال شهرين',
      'زيارة أسبوعية',
      'خدمات تجديد غرفة المقدمة من شركة',
    ]);
  });

  describe('isListed', () => {
    const active = { phone: null, isDisabled: false, isBlocked: false };
    const data = { name: 'اسم', services: null, about: null };
    const identity = (status: string, user: object) => ({
      id: 'i1',
      userId: 'u1',
      useAccountPhone: true,
      contactPhone: null,
      user,
      companyData: { ...data, status },
      officeData: { ...data, status },
      properties: [],
      projects: [],
    });

    it.each([
      ['approved and active', 'APPROVED', active, true],
      ['still under review', 'PENDING', active, false],
      ['rejected', 'REJECTED', active, false],
      ['suspended', 'APPROVED', { ...active, isDisabled: true }, false],
      ['blocked', 'APPROVED', { ...active, isBlocked: true }, false],
    ])('%s: %s', async (_case, status, user, expected) => {
      prisma.identity.findFirst.mockResolvedValue(identity(status, user));
      expect((await service.findCompanyDetails('i1')).isListed).toBe(expected);
      expect((await service.findOfficeDetails('i1')).isListed).toBe(expected);
    });
  });

  describe('findOfficeDetails listings', () => {
    const office = (properties: unknown[]) => ({
      id: 'office-1',
      userId: 'user-1',
      type: 'OFFICE',
      useAccountPhone: true,
      user: { phone: '+96599990000' },
      officeData: {
        name: 'المنار',
        logoUrl: null,
        isVerified: true,
        about: null,
        hqLocation: null,
        licenseNumber: '1',
        services: null,
      },
      properties,
    });

    // «إضافة خدمة»: the office's own description, not a made-up one
    it("shows a service's own description", async () => {
      prisma.identity.findFirst.mockResolvedValue({
        ...office([]),
        officeData: { ...office([]).officeData, services: 'طلب تبادل، تقييم' },
      });
      prisma.companyService.findMany.mockResolvedValueOnce([
        { title: 'طلب تبادل', description: 'نطابق طلبات البدل' },
      ]);

      const res = await service.findOfficeDetails('office-1');

      expect(res.services).toEqual([
        expect.objectContaining({
          title: 'طلب تبادل',
          description: 'نطابق طلبات البدل',
        }),
        expect.objectContaining({
          title: 'تقييم',
          description: 'خدمات تقييم المقدمة من المنار',
        }),
      ]);
      expect(res.servicesCount).toBe(2);
    });

    // «ادارة الاعلانات» › «السماح بالاتصال المباشر»
    it.each([
      [true, '+96551112222'],
      [false, null],
    ])('calls allowed %s: each ad carries %s', async (allowed, phone) => {
      const row = office([{ id: 'p1', phoneNumber: '+96551112222' }]);
      prisma.identity.findFirst.mockResolvedValue({
        ...row,
        officeData: { ...row.officeData, adsAllowCall: allowed },
      });

      const res = await service.findOfficeDetails('office-1');

      expect(res.properties[0]).toMatchObject({
        showPhone: allowed,
        phoneNumber: phone,
        phone,
      });
    });

    it('asks only for live ads, newest first', async () => {
      prisma.identity.findFirst.mockResolvedValue(office([]));

      await service.findOfficeDetails('office-1');

      const args = (
        prisma.identity.findFirst.mock.calls as {
          include: {
            properties: { where: unknown; orderBy: unknown[] };
          };
        }[][]
      )[0][0];
      expect(args.include.properties.where).toEqual({
        status: 'ACTIVE',
        isHidden: false,
      });
      expect(args.include.properties.orderBy[0]).toEqual({
        publishedAt: 'desc',
      });
    });

    // The الاعلانات tab groups by governorate, then by deal type
    it('sends each listing its governorate, deal type and exchange years', async () => {
      prisma.identity.findFirst.mockResolvedValue(
        office([
          {
            id: 'p1',
            images: [],
            price: 450,
            isFeatured: false,
            category: 'HOUSE',
            location: 'العاصمة - الشامية',
            areaSize: 400,
            beds: 3,
            baths: 2,
            createdAt: new Date(),
            publishedAt: new Date(),
            phoneNumber: null,
            propertyIncome: null,
            type: 'EXCHANGE',
            governorateId: 'capital',
            requestYear: 2021,
            requiredYear: 2023,
          },
        ]),
      );

      const result = await service.findOfficeDetails('office-1');

      expect(result.properties[0]).toMatchObject({
        listingType: 'EXCHANGE',
        governorateId: 'capital',
        requestYear: 2021,
        requiredYear: 2023,
      });
      expect(result.listingsCount).toBe(1);
    });
  });
});
