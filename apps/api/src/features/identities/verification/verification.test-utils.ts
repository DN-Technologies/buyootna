import { PrismaService } from 'src/core/prisma/prisma.service';
import { StorageService } from 'src/core/storage/storage.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { CompanyVerificationService } from './company-verification.service';
import { VerificationRenewalService } from './verification-renewal.service';
import { VerificationRepository } from './verification-repository';
import { VerificationReviewService } from './verification-review.service';

// Shared by the «طلب التوثيق» specs: a request row, an in-memory Prisma
// double and the services wired over it.

export const file = {
  originalname: 'license.jpg',
  size: 204800,
  mimetype: 'image/jpeg',
} as Express.Multer.File;

export const request = (over: Record<string, unknown> = {}) => ({
  id: 'vr-1',
  identityId: 'company-1',
  status: 'PENDING',
  kind: 'NEW',
  licenseActivity: 'مقاول عام',
  licenseNumber: '6743963845',
  licenseExpiry: '15 ابريل 2027',
  licenseExpiresAt: null as Date | null,
  licenseFileUrl: 'https://cdn/old.jpg',
  licenseFileName: 'license.jpg',
  licenseFileSize: 204800,
  licenseFileType: 'image/jpeg',
  issues: null,
  submittedAt: new Date('2026-11-07T09:35:00Z'),
  reviewedAt: null,
  reviewedById: null,
  createdAt: new Date('2026-11-07T09:35:00Z'),
  updatedAt: new Date('2026-11-07T09:35:00Z'),
  ...over,
});

export type Row = ReturnType<typeof request>;

export const makePrisma = () => {
  const db = {
    identity: {
      findFirst: jest.fn().mockResolvedValue({
        id: 'company-1',
        type: 'COMPANY',
        companyData: { isVerified: false },
      }),
      findUnique: jest.fn().mockResolvedValue({ type: 'COMPANY' }),
    },
    companyVerificationRequest: {
      findFirst: jest.fn().mockResolvedValue(null),
      create: jest.fn(({ data }: { data: Partial<Row> }) => request(data)),
      update: jest.fn(({ data }: { data: Partial<Row> }) => request(data)),
    },
    companyIdentityData: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    officeIdentityData: {
      findFirst: jest.fn().mockResolvedValue(null),
      findMany: jest.fn().mockResolvedValue([]),
      update: jest.fn(),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    $transaction: jest.fn(),
  };
  db.$transaction.mockImplementation((fn: (tx: typeof db) => unknown) =>
    fn(db),
  );
  return db;
};

export const makeStorage = () => ({
  uploadFile: jest.fn().mockResolvedValue('https://cdn/new.jpg'),
  deleteFile: jest.fn().mockResolvedValue(undefined),
});

/** The license-renewal flag: on unless a test turns it off. */
export const makeFlags = () => ({
  isEnabled: jest.fn().mockResolvedValue(true),
});

export function makeServices() {
  const prisma = makePrisma();
  const storage = makeStorage();
  const flags = makeFlags();
  const db = prisma as unknown as PrismaService;
  const files = storage as unknown as StorageService;
  const repo = new VerificationRepository(db);
  return {
    prisma,
    storage,
    flags,
    owner: new CompanyVerificationService(
      db,
      files,
      repo,
      new VerificationRenewalService(db, files),
      flags as unknown as FeatureFlagsService,
    ),
    review: new VerificationReviewService(db, repo),
  };
}

/** The data the n-th update of a request wrote. */
export const updatedData = (prisma: ReturnType<typeof makePrisma>, n = 0) =>
  (
    prisma.companyVerificationRequest.update.mock.calls[n] as [
      { data: Record<string, unknown> },
    ]
  )[0].data;

/** The data the n-th request created. */
export const createdData = (prisma: ReturnType<typeof makePrisma>, n = 0) =>
  (
    prisma.companyVerificationRequest.create.mock.calls[n] as [
      { data: Record<string, unknown> },
    ]
  )[0].data;
