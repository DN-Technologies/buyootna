import {
  BadRequestException,
  ForbiddenException,
  NotFoundException,
} from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import {
  cleanOverlay,
  OVERLAY_TEMPLATE_KEYS,
} from '../templates/template.rules';
import {
  BUILT_IN_TEMPLATES,
  TEMPLATE_STYLES,
} from '../templates/templates.data';
import { TemplatesService } from '../templates/templates.service';

const office = {
  userId: 'u1',
  identityId: 'biz',
  identityType: 'OFFICE',
} as RequestUser;
const customer = {
  userId: 'u1',
  identityId: 'me',
  identityType: 'INDIVIDUAL',
} as RequestUser;
const overlay = {
  template: 'apartment-sale',
  title: ' شقة في السالمية ',
  tag: 'للبيع',
  style: 'navy' as const,
  showPrice: true,
};

function setup() {
  const prisma = {
    storyTemplate: {
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn((args: { data: { name: string; overlay: unknown } }) =>
        Promise.resolve({
          id: 't1',
          name: args.data.name,
          overlay: args.data.overlay,
          createdAt: new Date('2026-12-24T00:00:00.000Z'),
        }),
      ),
      deleteMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
  };
  return {
    prisma,
    service: new TemplatesService(prisma as unknown as PrismaService),
  };
}

describe('F4: the built-in templates (data)', () => {
  it("the spec's seven, each well formed, keys unique", () => {
    expect(BUILT_IN_TEMPLATES.map((t) => t.name.ar)).toEqual([
      'شقة للبيع',
      'فيلا للإيجار',
      'أرض استثمارية',
      'عرض خاص',
      'عقار جديد',
      'تخفيض السعر',
      'تم البيع / التأجير',
    ]);
    expect(new Set(BUILT_IN_TEMPLATES.map((t) => t.key)).size).toBe(
      BUILT_IN_TEMPLATES.length,
    );
    for (const t of BUILT_IN_TEMPLATES) {
      expect(t.key).toMatch(/^[a-z0-9-]{1,40}$/);
      expect(TEMPLATE_STYLES).toContain(t.style);
      for (const text of [
        t.name.ar,
        t.name.en,
        t.tag.ar,
        t.tag.en,
        t.title.ar,
        t.title.en,
      ]) {
        expect(text.trim()).toBeTruthy();
      }
      expect(t.tag.ar.length).toBeLessThanOrEqual(24);
    }
    expect(OVERLAY_TEMPLATE_KEYS).toContain('custom');
  });
});

describe('F4: an overlay as stored', () => {
  it('trimmed; an empty tag dropped; unknown template or style refused', () => {
    expect(cleanOverlay({ ...overlay, tag: '  ' })).toEqual({
      template: 'apartment-sale',
      title: 'شقة في السالمية',
      style: 'navy',
      showPrice: true,
    });
    expect(() => cleanOverlay({ ...overlay, title: '  ' })).toThrow(
      BadRequestException,
    );
    expect(() => cleanOverlay({ ...overlay, template: 'nope' })).toThrow(
      BadRequestException,
    );
    expect(() => cleanOverlay({ ...overlay, style: 'pink' as never })).toThrow(
      BadRequestException,
    );
  });
});

describe('F4: «قوالبي»', () => {
  it('lists the built-ins and its own, on its own business persona only', async () => {
    const { service, prisma } = setup();
    const list = await service.list(office);
    expect(list.builtIn).toBe(BUILT_IN_TEMPLATES);
    expect(prisma.storyTemplate.findMany).toHaveBeenCalledWith(
      expect.objectContaining({
        where: { businessIdentityId: 'biz' },
        take: 20,
      }),
    );
    await expect(service.list(customer)).rejects.toThrow(ForbiddenException);
  });

  it('saves a cleaned copy; 20 at most', async () => {
    const { service, prisma } = setup();
    const saved = await service.save(office, { name: ' عروضي ', overlay });
    expect(saved).toMatchObject({
      id: 't1',
      name: 'عروضي',
      overlay: { title: 'شقة في السالمية' },
    });
    prisma.storyTemplate.count.mockResolvedValueOnce(20);
    await expect(
      service.save(office, { name: 'أخرى', overlay }),
    ).rejects.toThrow('20');
  });

  it('deletes only its own', async () => {
    const { service, prisma } = setup();
    await service.remove(office, 't1');
    expect(prisma.storyTemplate.deleteMany).toHaveBeenCalledWith({
      where: { id: 't1', businessIdentityId: 'biz' },
    });
    prisma.storyTemplate.deleteMany.mockResolvedValueOnce({ count: 0 });
    await expect(service.remove(office, 't2')).rejects.toThrow(
      NotFoundException,
    );
  });
});
