import {
  BadRequestException,
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { Prisma } from '@prisma/client';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import type { SaveTemplateDto } from './dto/story-overlay.dto';
import {
  cleanOverlay,
  type StoryOverlay,
  TEMPLATE_LIMITS,
  TEMPLATE_TEXT,
} from './template.rules';
import { BUILT_IN_TEMPLATES, type BuiltInTemplate } from './templates.data';

export interface MyTemplate {
  id: string;
  name: string;
  overlay: StoryOverlay;
  createdAt: string;
}

/**
 * Business Stories F4 «قوالب»: the built-in list (data) and the business's
 * own «قوالبي» (20 at most, its own only). Companies and offices only.
 */
@Injectable()
export class TemplatesService {
  constructor(private readonly prisma: PrismaService) {}

  async list(
    user: RequestUser,
  ): Promise<{ builtIn: BuiltInTemplate[]; mine: MyTemplate[] }> {
    const businessId = this.business(user);
    const rows = await this.prisma.storyTemplate.findMany({
      where: { businessIdentityId: businessId },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: TEMPLATE_LIMITS.mine,
      select: { id: true, name: true, overlay: true, createdAt: true },
    });
    return {
      builtIn: BUILT_IN_TEMPLATES,
      mine: rows.map((r) => ({
        id: r.id,
        name: r.name,
        overlay: r.overlay as unknown as StoryOverlay,
        createdAt: r.createdAt.toISOString(),
      })),
    };
  }

  async save(user: RequestUser, dto: SaveTemplateDto): Promise<MyTemplate> {
    const businessId = this.business(user);
    const name = dto.name.trim();
    if (!name) throw new BadRequestException(TEMPLATE_TEXT.badTemplate);
    assertCleanContent(name);
    // Saved from «قوالبي» it's custom; from a built-in it keeps its key
    const overlay = cleanOverlay(dto.overlay);
    const count = await this.prisma.storyTemplate.count({
      where: { businessIdentityId: businessId },
    });
    if (count >= TEMPLATE_LIMITS.mine) {
      throw new BadRequestException(TEMPLATE_TEXT.tooMany);
    }
    const row = await this.prisma.storyTemplate.create({
      data: {
        businessIdentityId: businessId,
        name,
        overlay: overlay as unknown as Prisma.InputJsonValue,
      },
      select: { id: true, name: true, overlay: true, createdAt: true },
    });
    return {
      id: row.id,
      name: row.name,
      overlay: row.overlay as unknown as StoryOverlay,
      createdAt: row.createdAt.toISOString(),
    };
  }

  async remove(user: RequestUser, id: string): Promise<void> {
    const businessId = this.business(user);
    const gone = await this.prisma.storyTemplate.deleteMany({
      where: { id, businessIdentityId: businessId },
    });
    if (gone.count === 0) throw new NotFoundException(TEMPLATE_TEXT.notFound);
  }

  private business(user: RequestUser): string {
    if (user.identityType !== 'COMPANY' && user.identityType !== 'OFFICE') {
      throw new ForbiddenException();
    }
    return user.identityId;
  }
}
