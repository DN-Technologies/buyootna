import { Test, TestingModule } from '@nestjs/testing';
import { NotFoundException } from '@nestjs/common';
import { AdminRequestsService } from './admin-requests.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { CompanyRequestsService } from '../../../company/company-requests/company-requests.service';

describe('AdminRequestsService', () => {
  let service: AdminRequestsService;
  let prisma: {
    user: { findUnique: jest.Mock };
    identity: { findFirst: jest.Mock };
    companyRequest: { findMany: jest.Mock };
    companyInvoice: { findMany: jest.Mock };
  };
  let companyRequestsService: { findForIdentityAsAdmin: jest.Mock };

  beforeEach(async () => {
    prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue({
          id: 'user-1',
          role: 'INDIVIDUAL',
          identities: [{ id: 'identity-1', type: 'INDIVIDUAL' }],
        }),
      },
      identity: {
        findFirst: jest
          .fn()
          .mockResolvedValue({ id: 'identity-2', type: 'COMPANY' }),
      },
      companyRequest: { findMany: jest.fn().mockResolvedValue([]) },
      companyInvoice: { findMany: jest.fn().mockResolvedValue([]) },
    };
    companyRequestsService = {
      findForIdentityAsAdmin: jest.fn().mockResolvedValue([]),
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminRequestsService,
        { provide: PrismaService, useValue: prisma },
        { provide: CompanyRequestsService, useValue: companyRequestsService },
      ],
    }).compile();

    service = module.get<AdminRequestsService>(AdminRequestsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  it("lists the named identity's requests, as its type", async () => {
    await service.getRequestsForUser('user-1', 'identity-2');

    expect(prisma.identity.findFirst).toHaveBeenCalledWith({
      where: { id: 'identity-2', userId: 'user-1' },
      select: { id: true, type: true },
    });
    expect(companyRequestsService.findForIdentityAsAdmin).toHaveBeenCalledWith(
      'identity-2',
      'COMPANY',
    );
    expect(prisma.user.findUnique).not.toHaveBeenCalled();
  });

  it("refuses an identity that isn't the user's", async () => {
    prisma.identity.findFirst.mockResolvedValue(null);
    await expect(
      service.getRequestsForUser('user-1', 'someone-elses'),
    ).rejects.toThrow(NotFoundException);
  });

  it('throws NotFoundException when the user does not exist', async () => {
    prisma.user.findUnique.mockResolvedValue(null);
    await expect(service.getRequestsForUser('missing')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('returns an empty array when the user has no identity', async () => {
    prisma.user.findUnique.mockResolvedValue({
      id: 'user-1',
      role: 'INDIVIDUAL',
      identities: [],
    });

    const result = await service.getRequestsForUser('user-1');
    expect(result).toEqual([]);
    expect(
      companyRequestsService.findForIdentityAsAdmin,
    ).not.toHaveBeenCalled();
  });

  it('delegates to CompanyRequestsService with the identity id and type', async () => {
    await service.getRequestsForUser('user-1');

    expect(companyRequestsService.findForIdentityAsAdmin).toHaveBeenCalledWith(
      'identity-1',
      'INDIVIDUAL',
    );
  });

  it('adds offers, the last update and the companies (Figma 5634:110224)', async () => {
    companyRequestsService.findForIdentityAsAdmin.mockResolvedValue([
      { id: 'req-1', title: 'سباكة' },
      { id: 'req-2', title: 'دهان' },
    ]);
    const company = (id: string, name: string) => ({
      id,
      userId: `user-${id}`,
      companyData: { name, services: 'مقاولات' },
      officeData: null,
    });
    prisma.companyRequest.findMany.mockResolvedValue([
      {
        id: 'req-1',
        updatedAt: new Date('2026-12-13T08:00:00Z'),
        targetIdentity: null,
        offers: [
          { status: 'SENT', provider: company('c1', 'النبض') },
          { status: 'ACCEPTED', provider: company('c2', 'المجد') },
        ],
      },
      {
        id: 'req-2',
        updatedAt: new Date('2026-12-12T08:00:00Z'),
        targetIdentity: company('c1', 'النبض'),
        offers: [],
      },
    ]);

    const rows = await service.getRequestsForUser('user-1');

    expect(rows).toEqual([
      {
        id: 'req-1',
        title: 'سباكة',
        updatedAt: '2026-12-13T08:00:00.000Z',
        offersCount: 2,
        targetCompany: null,
        offerCompanies: [
          {
            identityId: 'c1',
            userId: 'user-c1',
            name: 'النبض',
            services: 'مقاولات',
            offerStatus: 'SENT',
          },
          {
            identityId: 'c2',
            userId: 'user-c2',
            name: 'المجد',
            services: 'مقاولات',
            offerStatus: 'ACCEPTED',
          },
        ],
      },
      {
        id: 'req-2',
        title: 'دهان',
        updatedAt: '2026-12-12T08:00:00.000Z',
        offersCount: 0,
        targetCompany: {
          identityId: 'c1',
          userId: 'user-c1',
          name: 'النبض',
          services: 'مقاولات',
        },
        offerCompanies: [],
      },
    ]);
  });

  it('lists the invoices sent to the persona, as the client sees them', async () => {
    prisma.companyInvoice.findMany.mockResolvedValue([
      {
        id: 'inv-1',
        invoiceNo: 'INV-2026-00124',
        title: 'تشطيب محل تجاري',
        clientName: 'سارة',
        clientIdentityId: 'identity-2',
        clientIdentity: { type: 'INDIVIDUAL' },
        identity: {
          companyData: { name: 'النبض', logoUrl: null, specialty: null },
        },
        issueDate: new Date('2026-05-05'),
        items: [],
        subtotal: 100,
        discount: 0,
        total: 100,
        status: 'SENT',
        paidAt: new Date('2026-05-05'),
        publicToken: null,
        createdAt: new Date('2026-05-05'),
      },
    ]);

    const rows = await service.getServiceInvoicesForUser(
      'user-1',
      'identity-2',
    );

    expect(prisma.companyInvoice.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { clientIdentityId: 'identity-2', clientDeletedAt: null },
      }),
    );
    expect(rows[0]).toEqual(
      expect.objectContaining({
        invoiceNo: 'INV-2026-00124',
        title: 'تشطيب محل تجاري',
        total: 100,
        company: { name: 'النبض', logoUrl: null, specialty: null },
      }),
    );
  });

  it('returns no invoices for a user without a persona', async () => {
    prisma.user.findUnique.mockResolvedValue({ id: 'user-1', identities: [] });
    expect(await service.getServiceInvoicesForUser('user-1')).toEqual([]);
    expect(prisma.companyInvoice.findMany).not.toHaveBeenCalled();
  });
});
