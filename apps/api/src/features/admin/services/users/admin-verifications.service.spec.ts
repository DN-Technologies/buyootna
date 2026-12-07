import { Test, TestingModule } from '@nestjs/testing';
import { AdminVerificationsService } from './admin-verifications.service';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { ApprovalStatus } from '@prisma/client';

describe('AdminVerificationsService', () => {
  let service: AdminVerificationsService;
  let prisma: {
    companyIdentityData: {
      findMany: jest.Mock;
      count: jest.Mock;
    };
    officeIdentityData: {
      findMany: jest.Mock;
    };
    companyVerificationRequest: { count: jest.Mock };
  };

  beforeEach(async () => {
    prisma = {
      companyIdentityData: {
        findMany: jest.fn(),
        count: jest.fn().mockResolvedValue(0),
      },
      officeIdentityData: {
        findMany: jest.fn(),
      },
      companyVerificationRequest: { count: jest.fn().mockResolvedValue(0) },
    };

    const module: TestingModule = await Test.createTestingModule({
      providers: [
        AdminVerificationsService,
        {
          provide: PrismaService,
          useValue: prisma,
        },
      ],
    }).compile();

    service = module.get<AdminVerificationsService>(AdminVerificationsService);
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });

  describe('getVerifications', () => {
    const mockCompany = {
      id: 'c-1',
      identityId: 'ident-c-1',
      name: 'شركة الفوز العقارية',
      // A company is live from sign-up; its row follows «طلب التوثيق»
      status: ApprovalStatus.APPROVED,
      isVerified: false,
      licenseNumber: null,
      licenseActivity: 'وساطة عقارية',
      licenseExpiry: '2026-12-31',
      licenseFileUrl: 'https://example.com/license.pdf',
      logoUrl: null,
      createdAt: new Date('2026-03-01T10:00:00Z'),
      updatedAt: new Date('2026-03-01T10:00:00Z'),
      identity: {
        user: {
          id: 'user-c-1',
          email: 'company@example.com',
          phone: '+96599998888',
          isBlocked: false,
          isDisabled: false,
        },
        verificationRequests: [
          {
            id: 'vr-1',
            status: 'PENDING',
            licenseNumber: 'LIC-12345',
            licenseActivity: 'وساطة عقارية',
            licenseExpiry: '2026-12-31',
            licenseFileUrl: 'https://example.com/license.pdf',
            issues: null,
            submittedAt: new Date('2026-03-01T10:00:00Z'),
          },
        ],
      },
    };

    const mockOffice = {
      id: 'o-1',
      identityId: 'ident-o-1',
      name: 'مكتب الرياض',
      status: ApprovalStatus.APPROVED,
      // A verified office (owner: offices as companies, by the badge)
      isVerified: true,
      licenseNumber: 'LIC-67890',
      licenseActivity: 'تسويق عقاري',
      licenseExpiry: '2027-01-01',
      licenseFileUrl: null,
      logoUrl: null,
      createdAt: new Date('2026-03-02T10:00:00Z'),
      updatedAt: new Date('2026-03-02T10:00:00Z'),
      identity: {
        user: {
          id: 'user-o-1',
          email: 'office@example.com',
          phone: '+96599997777',
          isBlocked: true,
          isDisabled: false,
        },
        verificationRequests: [],
      },
    };

    it('merges companies and offices, sorts, and calculates stats', async () => {
      prisma.companyIdentityData.findMany.mockResolvedValue([mockCompany]);
      prisma.officeIdentityData.findMany.mockResolvedValue([mockOffice]);

      prisma.companyIdentityData.count.mockResolvedValueOnce(5); // all companies
      (prisma.officeIdentityData as any).count = jest
        .fn()
        .mockResolvedValueOnce(3); // all offices
      // «طلب التوثيق» of companies and offices (one table): pending,
      // approved today, sent back today
      prisma.companyVerificationRequest.count
        .mockResolvedValueOnce(3)
        .mockResolvedValueOnce(1)
        .mockResolvedValueOnce(0);

      const result = await service.getVerifications({
        status: 'ALL',
        sortOrder: 'NEWEST',
        page: 1,
        limit: 10,
      });

      expect(result.data).toHaveLength(2);
      // Newest first: mockOffice (March 2) should be first
      expect(result.data[0].identityId).toBe('ident-o-1');
      expect(result.data[0].accountType).toBe('مكتب عقاري');
      expect(result.data[0].status).toBe('موثق');
      expect(result.data[0].accountStatus).toBe('موقوف'); // blocked user
      expect(result.data[0].attachmentsText).toBe('0');
      expect(result.data[0].actionLabel).toBe('عرض');

      // Second: mockCompany (March 1)
      expect(result.data[1].identityId).toBe('ident-c-1');
      expect(result.data[1].accountType).toBe('شركة');
      expect(result.data[1].status).toBe('قيد الانتظار');
      expect(result.data[1].accountStatus).toBe('نشط');
      expect(result.data[1].attachmentsText).toBe('1');
      expect(result.data[1].actionLabel).toBe('مراجعة');
      // The licence under review is the request's
      expect(result.data[1].licenseNumber).toBe('LIC-12345');
      expect(result.data[1].verificationRequestId).toBe('vr-1');

      expect(result.counts.all).toBe(8);
      expect(result.counts.companies).toBe(5);
      expect(result.counts.offices).toBe(3);
      expect(result.stats.pendingCount).toBe(3);
      expect(result.stats.approvedTodayCount).toBe(1);
    });

    // «تحديث البيانات»: still «موثق», but waiting for the admin
    it('a verified office renewing its licence is to review, tagged as a renewal', async () => {
      prisma.companyIdentityData.findMany.mockResolvedValue([]);
      prisma.officeIdentityData.findMany.mockResolvedValue([
        {
          ...mockOffice,
          identity: {
            ...mockOffice.identity,
            verificationRequests: [
              {
                id: 'vr-2',
                status: 'PENDING',
                kind: 'RENEWAL',
                licenseNumber: 'LIC-67890',
                licenseActivity: 'تسويق عقاري',
                licenseExpiry: '1 يناير 2028',
                licenseFileUrl: 'https://example.com/new.pdf',
                issues: null,
                submittedAt: new Date('2026-12-05T10:00:00Z'),
              },
            ],
          },
        },
      ]);
      prisma.companyIdentityData.count.mockResolvedValue(0);
      (prisma.officeIdentityData as any).count = jest.fn().mockResolvedValue(1);
      prisma.companyVerificationRequest.count.mockResolvedValue(0);

      const [row] = (
        await service.getVerifications({
          status: 'ALL',
          sortOrder: 'NEWEST',
          page: 1,
          limit: 10,
        })
      ).data;

      expect(row).toMatchObject({
        status: 'موثق',
        actionLabel: 'مراجعة',
        verificationRequestKind: 'RENEWAL',
        licenseExpiry: '1 يناير 2028',
        currentLicenseExpiry: '2027-01-01',
      });
    });

    it('filters exclusively by accountType when specified', async () => {
      prisma.companyIdentityData.findMany.mockResolvedValue([mockCompany]);
      prisma.officeIdentityData.findMany.mockResolvedValue([]);
      (prisma.officeIdentityData as any).count = jest.fn().mockResolvedValue(0);

      const result = await service.getVerifications({
        accountType: 'شركة',
      });

      expect(prisma.officeIdentityData.findMany).not.toHaveBeenCalled();
      expect(result.data).toHaveLength(1);
      expect(result.data[0].accountType).toBe('شركة');
    });
  });
});
