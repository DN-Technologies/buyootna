import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import type { PrismaService } from '../../core/prisma/prisma.service';
import { CreateOfficeServiceDto } from './dto/create-office-service.dto';
import { OfficeServicesService } from './office-services.service';

jest.mock('../identities/persona-rules', () => ({
  assertApprovedProvider: jest.fn().mockResolvedValue(undefined),
}));
const { assertApprovedProvider } = jest.requireMock<{
  assertApprovedProvider: jest.Mock;
}>('../identities/persona-rules');

const makePrisma = () => {
  const db = {
    identity: {
      findUnique: jest.fn().mockResolvedValue({
        id: 'office-1',
        officeData: { name: 'مكتب الفيروز', services: 'تقييم عقاري' },
      }),
    },
    companyService: {
      findMany: jest.fn().mockResolvedValue([]),
      create: jest.fn(({ data }: { data: Record<string, unknown> }) => ({
        id: 'svc-1',
        createdAt: new Date('2026-11-17T00:00:00Z'),
        ...data,
      })),
    },
    officeIdentityData: { update: jest.fn((args: unknown) => args) },
    $transaction: jest.fn((ops: unknown[]) => Promise.all(ops)),
  };
  return db;
};

const dto = {
  type: 'البحث عن طلبات للبدل',
  title: 'طلب تنسيق وتبادل عقاري',
  description: 'نطابق طلبات البدل في منطقتك',
};

describe('OfficeServicesService («إضافة خدمة»)', () => {
  let prisma: ReturnType<typeof makePrisma>;
  let service: OfficeServicesService;
  beforeEach(() => {
    jest.clearAllMocks();
    prisma = makePrisma();
    service = new OfficeServicesService(prisma as unknown as PrismaService);
  });

  it('adds the service and keeps the legacy text in step', async () => {
    const res = await service.create('office-1', 'OFFICE', dto);

    expect(prisma.companyService.create).toHaveBeenCalledWith({
      data: {
        identityId: 'office-1',
        specialty: 'عقاري',
        type: dto.type,
        title: dto.title,
        description: dto.description,
      },
    });
    expect(prisma.officeIdentityData.update).toHaveBeenCalledWith({
      where: { identityId: 'office-1' },
      data: { services: 'تقييم عقاري، طلب تنسيق وتبادل عقاري' },
    });
    expect(res.service).toMatchObject({
      type: dto.type,
      title: dto.title,
      description: dto.description,
    });
  });

  it('is for offices only, and approved ones', async () => {
    await expect(service.create('company-1', 'COMPANY', dto)).rejects.toThrow(
      ForbiddenException,
    );
    assertApprovedProvider.mockRejectedValueOnce(
      new ForbiddenException('قيد المراجعة'),
    );
    await expect(service.create('office-1', 'OFFICE', dto)).rejects.toThrow(
      ForbiddenException,
    );
    expect(prisma.companyService.create).not.toHaveBeenCalled();
  });

  it('refuses a service it already has', async () => {
    await expect(
      service.create('office-1', 'OFFICE', { ...dto, title: 'تقييم عقاري' }),
    ).rejects.toThrow(BadRequestException);

    prisma.companyService.findMany.mockResolvedValue([{ title: dto.title }]);
    await expect(service.create('office-1', 'OFFICE', dto)).rejects.toThrow(
      BadRequestException,
    );
  });

  it('needs the office profile', async () => {
    prisma.identity.findUnique.mockResolvedValue(null);
    await expect(service.create('office-1', 'OFFICE', dto)).rejects.toThrow(
      NotFoundException,
    );
  });

  it('lists the office’s services, newest first', async () => {
    prisma.companyService.findMany.mockResolvedValue([
      {
        id: 's2',
        type: dto.type,
        title: dto.title,
        description: dto.description,
        createdAt: new Date('2026-11-17T00:00:00Z'),
      },
    ]);
    const res = await service.listMine('office-1', 'OFFICE');
    expect(res.services[0]).toMatchObject({ id: 's2', title: dto.title });
  });
});

describe('CreateOfficeServiceDto', () => {
  const errorsOf = async (body: object) =>
    (await validate(plainToInstance(CreateOfficeServiceDto, body))).map(
      (e) => e.property,
    );

  it('takes one of the three types, a title and a description up to 100', async () => {
    expect(await errorsOf(dto)).toEqual([]);
    expect(await errorsOf({ ...dto, type: 'صيانة' })).toEqual(['type']);
    expect(await errorsOf({ ...dto, description: 'ا'.repeat(101) })).toEqual([
      'description',
    ]);
    expect(await errorsOf({ ...dto, title: '   ' })).toEqual(['title']);
  });
});
