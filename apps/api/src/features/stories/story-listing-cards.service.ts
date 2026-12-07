import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../core/prisma/prisma.service';
import { BUSINESS_STORIES_FLAG } from '../business-stories/business-stories.flag';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service';
import type { StoryPropertyLinkDto } from './dto/story-response.dto';

/**
 * Business Stories B1: the listing card on a story (price, size, rooms),
 * read live from the listing.
 *
 * Kept out of the mapper on purpose: with the `business-stories` flag off
 * for the caller (production) the story answers are exactly what they were,
 * with no extra query. With it on, one query fills the card fields of every
 * linked listing in the answer.
 */
@Injectable()
export class StoryListingCardsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async fill<T>(userId: string, pending: T | Promise<T>): Promise<T> {
    const answer = await pending;
    if (!(await this.flags.isEnabled(BUSINESS_STORIES_FLAG, userId))) {
      return answer;
    }
    const links = collectPropertyLinks(answer);
    if (links.length === 0) return answer;

    const rows = await this.prisma.property.findMany({
      where: { id: { in: [...new Set(links.map((l) => l.id))] } },
      select: {
        id: true,
        price: true,
        areaSize: true,
        beds: true,
        baths: true,
      },
    });
    const byId = new Map(rows.map((r) => [r.id, r]));
    for (const link of links) {
      const row = byId.get(link.id);
      link.price = row?.price ?? null;
      link.areaSize = row?.areaSize ?? null;
      link.beds = row?.beds ?? null;
      link.baths = row?.baths ?? null;
    }
    return answer;
  }
}

/**
 * Every story's `property` link in an answer (feed pages, an author's
 * stories, highlights, the archive), whatever its nesting.
 */
export function collectPropertyLinks(value: unknown): StoryPropertyLinkDto[] {
  const found: StoryPropertyLinkDto[] = [];
  const seen = new Set<object>();
  const visit = (node: unknown): void => {
    if (node === null || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    if (node instanceof Date) return;
    const record = node as Record<string, unknown>;
    const property = record.property;
    if (isPropertyLink(property)) found.push(property);
    for (const [key, child] of Object.entries(record)) {
      if (key !== 'property') visit(child);
    }
  };
  visit(value);
  return found;
}

function isPropertyLink(value: unknown): value is StoryPropertyLinkDto {
  if (value === null || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && 'coverUrl' in v && 'category' in v;
}
