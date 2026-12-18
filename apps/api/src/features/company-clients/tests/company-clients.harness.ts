import type { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../company-clients.service';

// «قائمة العملاء» (owner, Figma 11057-11191; decisions Q3-Q20): the shared
// mocks and fixtures of the company-clients specs, one spec per part of
// the service (list, entries, notes)

// A mock's argument, typed (no `any` in assertions)
export const argOf = <T = Record<string, unknown>>(
  mock: jest.Mock,
  call = 0,
  index = 0,
) => (mock.mock.calls as unknown[][])[call][index] as T;

export const persona = (id: string, name: string) => ({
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

export const entry = (over: Record<string, unknown>) => ({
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

/**
 * The service on a mocked Prisma, with the active persona the company
 * co-1 and nothing dealt with; reset before each test. Call it inside the
 * spec's top describe.
 */
export function clientsHarness() {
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
    // Business Stories C4: no lead unless a test says
    lead: { count: jest.fn().mockResolvedValue(0) },
    // Business Stories D1: no share unless a test says
    preferenceShare: { count: jest.fn().mockResolvedValue(0) },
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
    prisma.lead.count.mockResolvedValue(0);
    prisma.preferenceShare.count.mockResolvedValue(0);
  });
  return { prisma, service };
}
