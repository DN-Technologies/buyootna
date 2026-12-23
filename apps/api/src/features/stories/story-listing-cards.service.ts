import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';

import { PrismaService } from '../../core/prisma/prisma.service';
import { BUSINESS_STORIES_FLAG } from '../business-stories/business-stories.flag';
import { investmentYield } from '../business-stories/investment/investment.rules';
import type { StoryOverlay } from '../business-stories/templates/template.rules';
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

  async fill<T>(
    userId: string,
    pending: T | Promise<T>,
    now = new Date(),
  ): Promise<T> {
    const answer = await pending;
    if (!(await this.flags.isEnabled(BUSINESS_STORIES_FLAG, userId))) {
      return answer;
    }
    await this.fillClosed(answer);
    await this.fillOverlays(answer);
    const links = collectPropertyLinks(answer).filter((link) => !link.closed);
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
    await this.fillPriceDrops(answer, now);
    await this.fillInvestments(answer);
    return answer;
  }

  /**
   * F4 «قالب»: the template drawn over each story that has one (one query
   * for the whole answer). Flag off: never sent.
   */
  private async fillOverlays(answer: unknown): Promise<void> {
    const stories = collectStories(answer);
    if (stories.length === 0) return;
    const rows = await this.prisma.story.findMany({
      where: {
        id: { in: [...new Set(stories.map((s) => s.id))] },
        overlay: { not: Prisma.DbNull },
      },
      select: { id: true, overlay: true },
    });
    if (rows.length === 0) return;
    const byId = new Map(rows.map((r) => [r.id, r.overlay]));
    for (const story of stories) {
      const overlay = byId.get(story.id);
      if (overlay) story.overlay = overlay as unknown as StoryOverlay;
    }
  }

  /**
   * B8 «فرصة استثمارية»: the expected rent, and the yield worked out from it
   * and the price on the card (null without one), both estimates.
   */
  private async fillInvestments(answer: unknown): Promise<void> {
    const stories = collectStories(answer).filter(
      (s) =>
        isPropertyLink(s.property) &&
        !s.property.closed &&
        s.property.type === 'SALE',
    );
    if (stories.length === 0) return;
    const rows = await this.prisma.storyInvestment.findMany({
      where: { storyId: { in: [...new Set(stories.map((s) => s.id))] } },
      select: { storyId: true, annualRent: true },
    });
    const byStory = new Map(rows.map((r) => [r.storyId, r]));
    for (const { id, property } of stories) {
      const row = byStory.get(id);
      if (!row || !property) continue;
      property.investment = {
        annualRent: row.annualRent,
        yieldPct: investmentYield(row.annualRent, property.price),
        isEstimate: true,
      };
    }
  }

  /** B5: the old price on «تخفيض السعر» stories, only while it's true. */
  private async fillPriceDrops(answer: unknown, now: Date): Promise<void> {
    // Not once it's over (in a highlight or the archive): old news by then
    const stories = collectStories(answer).filter(
      (s) =>
        isPropertyLink(s.property) &&
        !s.property.closed &&
        new Date(s.expiresAt) > now,
    );
    if (stories.length === 0) return;
    const drops = await this.prisma.storyPriceDrop.findMany({
      where: { storyId: { in: [...new Set(stories.map((s) => s.id))] } },
      select: { storyId: true, oldPrice: true, newPrice: true },
    });
    const byStory = new Map(drops.map((d) => [d.storyId, d]));
    for (const { id, property } of stories) {
      const drop = byStory.get(id);
      const price = property?.price;
      if (drop && property && price && price <= drop.newPrice) {
        property.oldPrice = drop.oldPrice;
      }
    }
  }

  /**
   * B6: a story whose listing closed or expired has no link in the answer;
   * it gets one saying so, without the price. Sold, rented or exchanged
   * when its author closed it that way, else just not available.
   */
  private async fillClosed(answer: unknown): Promise<void> {
    const unlinked = collectStories(answer).filter((s) => s.property === null);
    if (unlinked.length === 0) return;
    const rows = await this.prisma.story.findMany({
      where: {
        id: { in: [...new Set(unlinked.map((s) => s.id))] },
        property: { status: { in: ['CLOSED', 'EXPIRED'] } },
      },
      select: {
        id: true,
        identityId: true,
        property: {
          select: {
            id: true,
            type: true,
            category: true,
            location: true,
            images: true,
            status: true,
            identityId: true,
            closing: { select: { reason: true } },
          },
        },
      },
    });
    const byStory = new Map(rows.map((r) => [r.id, r]));
    for (const story of unlinked) {
      const row = byStory.get(story.id);
      const p = row?.property;
      if (!p || p.identityId !== row.identityId) continue;
      const reason = p.status === 'CLOSED' ? p.closing?.reason : undefined;
      story.property = {
        id: p.id,
        type: p.type,
        category: p.category,
        location: p.location,
        coverUrl: p.images[0] ?? null,
        closed: reason && reason !== 'OTHER' ? reason : 'UNAVAILABLE',
      };
    }
  }
}

interface StoryNode {
  id: string;
  expiresAt: string;
  property: StoryPropertyLinkDto | null;
  overlay?: StoryOverlay;
}

/** Every story in an answer, whatever its nesting. */
function collectStories(value: unknown): StoryNode[] {
  const found: StoryNode[] = [];
  visitObjects(value, (node) => {
    if (
      typeof node.id === 'string' &&
      'mediaUrl' in node &&
      'property' in node
    ) {
      found.push(node as unknown as StoryNode);
    }
  });
  return found;
}

/** Every plain object inside a value, each once. */
function visitObjects(
  value: unknown,
  onObject: (node: Record<string, unknown>) => void,
): void {
  const seen = new Set<object>();
  const visit = (node: unknown): void => {
    if (node === null || typeof node !== 'object' || seen.has(node)) return;
    seen.add(node);
    if (node instanceof Date) return;
    if (Array.isArray(node)) {
      node.forEach(visit);
      return;
    }
    onObject(node as Record<string, unknown>);
    Object.values(node).forEach(visit);
  };
  visit(value);
}

/**
 * Every story's `property` link in an answer (feed pages, an author's
 * stories, highlights, the archive), whatever its nesting.
 */
export function collectPropertyLinks(value: unknown): StoryPropertyLinkDto[] {
  const found: StoryPropertyLinkDto[] = [];
  visitObjects(value, (node) => {
    if (isPropertyLink(node.property)) found.push(node.property);
  });
  return found;
}

function isPropertyLink(value: unknown): value is StoryPropertyLinkDto {
  if (value === null || typeof value !== 'object') return false;
  const v = value as Record<string, unknown>;
  return typeof v.id === 'string' && 'coverUrl' in v && 'category' in v;
}
