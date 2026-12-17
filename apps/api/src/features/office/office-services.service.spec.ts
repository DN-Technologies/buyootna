import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import type { PrismaService } from '../../core/prisma/prisma.service';
import { CreateOfficeServiceDto } from './dto/create-office-service.dto';
import {
  OfficeServicesService,
  officeServicesText,
} from './office-services.service';

jest.mock('../identities/persona-rules', () => ({
  assertApprovedProvider: jest.fn().mockResolvedValue(undefined),
  lockKeys: jest.fn().mockResolvedValue(undefined),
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

  it('takes a known type, a title and a description up to 200', async () => {
    expect(await errorsOf(dto)).toEqual([]);
    expect(await errorsOf({ ...dto, type: 'صيانة' })).toEqual(['type']);
    // Builds before the new names still send theirs
    expect(await errorsOf({ ...dto, type: 'البحث عن عقار للبيع' })).toEqual([]);
    expect(await errorsOf({ ...dto, description: 'ا'.repeat(200) })).toEqual(
      [],
    );
    expect(await errorsOf({ ...dto, description: 'ا'.repeat(201) })).toEqual([
      'description',
    ]);
    expect(await errorsOf({ ...dto, title: '   ' })).toEqual(['title']);
  });
});

describe('officeServicesText', () => {
  const row = (title: string, isHidden = false) => ({
    type: 'البحث عن عقار للبيع',
    title,
    isHidden,
  });

  it('keeps the parts typed by hand, and only the visible names', () => {
    expect(
      officeServicesText(
        'تقييم عقاري، أ، ب',
        [row('أ'), row('ب')],
        [row('أ', true), row('ب')],
      ),
    ).toBe('تقييم عقاري، ب');
  });

  it('a renamed service leaves no trace of its old name', () => {
    expect(officeServicesText('أ، ب', [row('أ')], [row('جديد')])).toBe(
      'ب، جديد',
    );
  });

  it('a name with a comma goes whole when it is hidden', () => {
    expect(
      officeServicesText(
        'بيع، شراء',
        [row('بيع، شراء')],
        [row('بيع، شراء', true)],
      ),
    ).toBeNull();
  });
});

describe('OfficeServicesService: ادارة الخدمات', () => {
  const rows = [
    {
      id: 's2',
      type: 'البحث عن عقار للبدل',
      title: 'تبادل',
      description: 'و2',
      isHidden: false,
      createdAt: new Date('2026-12-02'),
    },
    {
      id: 's1',
      type: 'البحث عن عقار للايجار',
      title: 'ايجار',
      description: 'و1',
      isHidden: false,
      createdAt: new Date('2026-12-01'),
    },
  ];
  let after: typeof rows;
  let companyService: Record<string, jest.Mock>;
  let officeIdentityData: Record<string, jest.Mock>;
  let service: OfficeServicesService;

  beforeEach(() => {
    after = rows;
    companyService = {
      findMany: jest
        .fn()
        .mockResolvedValueOnce(rows)
        .mockImplementation(() => Promise.resolve(after)),
      update: jest.fn(),
      updateMany: jest.fn(),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    };
    officeIdentityData = {
      findUniqueOrThrow: jest
        .fn()
        .mockResolvedValue({ services: 'تقييم، ايجار، تبادل' }),
      update: jest.fn(),
    };
    const tx = {
      companyService,
      officeIdentityData,
      $executeRaw: jest.fn(),
      $queryRaw: jest.fn(),
    };
    service = new OfficeServicesService({
      identity: {
        findUnique: jest
          .fn()
          .mockResolvedValue({ id: 'office-1', officeData: {} }),
      },
      $transaction: (run: (t: typeof tx) => unknown) => run(tx),
    } as unknown as PrismaService);
  });

  const savedText = () =>
    (
      officeIdentityData.update.mock.calls as [
        { data: { services: string | null } },
      ][]
    )[0][0].data.services;

  it('hiding one takes its name off the text, and returns the list', async () => {
    after = rows.map((r) => (r.id === 's1' ? { ...r, isHidden: true } : r));
    const res = await service.update('office-1', 'OFFICE', 's1', {
      isHidden: true,
    });
    expect(companyService.update).toHaveBeenCalledWith({
      where: { id: 's1' },
      data: { title: undefined, description: undefined, isHidden: true },
    });
    expect(savedText()).toBe('تقييم، تبادل');
    expect(res.services.map((s) => [s.id, s.isHidden])).toEqual([
      ['s2', false],
      ['s1', true],
    ]);
  });

  it.each(['تبادل', 'تقييم'])(
    'refuses the name «%s», already used',
    async (title) => {
      await expect(
        service.update('office-1', 'OFFICE', 's1', { title }),
      ).rejects.toThrow(BadRequestException);
      expect(companyService.update).not.toHaveBeenCalled();
    },
  );

  it("never touches another office's service", async () => {
    await expect(
      service.update('office-1', 'OFFICE', 'theirs', { isHidden: true }),
    ).rejects.toThrow(NotFoundException);
    companyService.deleteMany.mockResolvedValue({ count: 0 });
    companyService.findMany.mockReset().mockResolvedValue(rows);
    await expect(
      service.remove('office-1', 'OFFICE', 'theirs'),
    ).rejects.toThrow(NotFoundException);
    expect(companyService.deleteMany).toHaveBeenCalledWith({
      where: { id: 'theirs', identityId: 'office-1' },
    });
  });

  it('delete all leaves nothing, typed services included', async () => {
    after = [];
    await service.removeAll('office-1', 'OFFICE');
    expect(companyService.deleteMany).toHaveBeenCalledWith({
      where: { identityId: 'office-1' },
    });
    expect(savedText()).toBeNull();
  });

  it('is for offices only', async () => {
    await expect(service.removeAll('c', 'COMPANY')).rejects.toThrow(
      ForbiddenException,
    );
    await expect(service.setAllHidden('c', 'COMPANY', true)).rejects.toThrow(
      ForbiddenException,
    );
  });
});
