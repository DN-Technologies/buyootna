import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { StoryEventKind } from '@prisma/client';

import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { lockKeys } from '../../identities/persona-rules';
import { activateStory } from '../../stories/stories-publishing';
import { storyStateChanged, uploadExpired } from '../../stories/stories.errors';
import {
  assertCanPublish,
  assertOwnListing,
  assertWithinLimits,
  storyLockKey,
} from '../../stories/stories.rules';
import { StoriesService } from '../../stories/stories.service';
import {
  assertMatchForListing,
  resolveStoryAudience,
} from '../audience/story-audience.resolver';
import { campaignFor } from '../campaigns/campaign.rules';
import { COLLECTION_LIMITS, COLLECTION_TEXT } from './collection.rules';
import type {
  CollectionUploadsView,
  CreateCollectionUploadsDto,
  PublishCollectionDto,
} from './dto/collections.dto';

export interface CollectionStoryView {
  id: string;
  propertyId: string | null;
  // LIVE: in its 24 hours; ENDED: past them; DELETED: removed by the
  // business
  state: 'LIVE' | 'ENDED' | 'DELETED';
  views: number;
  interested: number;
}

export interface CollectionView {
  id: string;
  title: string;
  publishedAt: string;
  campaignId: string | null;
  // Combined: the sum of its stories' numbers
  views: number;
  interested: number;
  inquiries: number;
  viewings: number;
  stories: CollectionStoryView[];
}

const INQUIRY: StoryEventKind[] = ['DETAILS_REQUESTED', 'QUESTION'];

/**
 * Business Stories F5 «مجموعة قصص». The app asks for all the upload
 * slots at once (a draft collection holds them; it replaces the profile's
 * older pending story or collection), uploads the files, then publishes
 * them together: every check runs for every story first, then all of them
 * go live in one transaction under the profile's lock, or none does.
 */
@Injectable()
export class CollectionsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stories: StoriesService,
  ) {}

  async uploads(
    identityId: string,
    dto: CreateCollectionUploadsDto,
    now = new Date(),
  ): Promise<CollectionUploadsView> {
    let collectionId = '';
    const slots = await this.stories.createSlots(identityId, dto.items, now, {
      create: async (tx) => {
        // One draft at a time: an older one's uploads were just replaced
        await tx.storyCollection.deleteMany({
          where: { businessIdentityId: identityId, publishedAt: null },
        });
        const row = await tx.storyCollection.create({
          data: { businessIdentityId: identityId },
          select: { id: true },
        });
        collectionId = row.id;
        return row.id;
      },
    });
    return { collectionId, slots };
  }

  async publish(
    identityId: string,
    id: string,
    dto: PublishCollectionDto,
    now = new Date(),
  ): Promise<CollectionView> {
    const collection = await this.prisma.storyCollection.findFirst({
      where: { id, businessIdentityId: identityId },
      select: { id: true, publishedAt: true },
    });
    if (!collection) throw new NotFoundException(COLLECTION_TEXT.notFound);
    // Repeating it returns the published collection
    if (collection.publishedAt) return this.view(identityId, id, now);

    const rows = await this.prisma.story.findMany({
      where: { collectionId: id, identityId },
      select: {
        id: true,
        identityId: true,
        status: true,
        mediaType: true,
        mediaKey: true,
        mediaBucket: true,
        mediaRegion: true,
        posterKey: true,
        posterSizeBytes: true,
        mediaContentType: true,
        mediaSizeBytes: true,
        expiresAt: true,
        failureReason: true,
      },
    });
    // A story replaced or refused: this collection can't go out any more
    if (rows.some((r) => r.status !== 'PENDING')) {
      throw new ConflictException({
        statusCode: 409,
        message: COLLECTION_TEXT.incomplete,
        code: 'COLLECTION_INCOMPLETE',
      });
    }
    if (rows.some((r) => r.expiresAt <= now)) throw uploadExpired();
    const asked = dto.items.map((i) => i.storyId);
    if (
      rows.length !== asked.length ||
      new Set(asked).size !== asked.length ||
      !asked.every((storyId) => rows.some((r) => r.id === storyId))
    ) {
      throw new BadRequestException(COLLECTION_TEXT.mismatch);
    }
    const listings = dto.items.map((i) => i.propertyId);
    if (new Set(listings).size !== listings.length) {
      throw new BadRequestException(COLLECTION_TEXT.sameListing);
    }
    assertCleanContent(dto.title, ...dto.items.map((i) => i.caption));

    await assertCanPublish(this.prisma, identityId);
    await assertWithinLimits(this.prisma, identityId, now, rows.length);
    for (const item of dto.items) {
      await assertOwnListing(this.prisma, item.propertyId, identityId);
      // A «يناسب إعلان» audience fits one listing only: refused here
      assertMatchForListing(dto.audience, item.propertyId);
    }
    // E1: one of its own campaigns (not paused, completed or archived)
    const campaignId =
      (await campaignFor(this.prisma, dto.campaignId, identityId))?.id ?? null;
    const audience = dto.audience
      ? await resolveStoryAudience(this.prisma, identityId, dto.audience)
      : null;

    // The files, each checked by the server; one refused stops them all
    const checks = new Map<
      string,
      Awaited<ReturnType<StoriesService['verifyUploadedMedia']>>
    >();
    for (const row of rows) {
      checks.set(row.id, await this.stories.verifyUploadedMedia(row, now));
    }

    await this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, storyLockKey(identityId));
      await assertWithinLimits(tx, identityId, now, rows.length);
      for (const [index, item] of dto.items.entries()) {
        const count = await activateStory(tx, {
          id: item.storyId,
          from: {
            status: 'PENDING',
            expiresAt: { gt: now },
            collectionId: id,
          },
          media: checks.get(item.storyId),
          caption: item.caption,
          propertyId: item.propertyId,
          drop: null,
          campaignId,
          audience,
          // A millisecond apart: shown in the order given
          now: new Date(now.getTime() + index),
        });
        // Changed meanwhile (replaced, expired): none goes out
        if (count === 0) throw storyStateChanged();
      }
      const moved = await tx.storyCollection.updateMany({
        where: { id, publishedAt: null },
        data: { title: dto.title, publishedAt: now, campaignId },
      });
      if (moved.count === 0) throw storyStateChanged();
    });
    return this.view(identityId, id, now);
  }

  /** The studio's «المجموعات»: published ones, newest first, with numbers. */
  async list(identityId: string, now = new Date()): Promise<CollectionView[]> {
    const rows = await this.prisma.storyCollection.findMany({
      where: { businessIdentityId: identityId, publishedAt: { not: null } },
      orderBy: [{ publishedAt: 'desc' }, { id: 'asc' }],
      take: COLLECTION_LIMITS.listed,
      select: { id: true },
    });
    return this.views(
      identityId,
      rows.map((r) => r.id),
      now,
    );
  }

  private async view(
    identityId: string,
    id: string,
    now: Date,
  ): Promise<CollectionView> {
    const [view] = await this.views(identityId, [id], now);
    if (!view) throw new NotFoundException(COLLECTION_TEXT.notFound);
    return view;
  }

  private async views(
    identityId: string,
    ids: string[],
    now: Date,
  ): Promise<CollectionView[]> {
    if (ids.length === 0) return [];
    const [collections, stories] = await Promise.all([
      this.prisma.storyCollection.findMany({
        where: {
          id: { in: ids },
          businessIdentityId: identityId,
          publishedAt: { not: null },
        },
        select: { id: true, title: true, publishedAt: true, campaignId: true },
      }),
      this.prisma.story.findMany({
        where: {
          collectionId: { in: ids },
          identityId,
          status: { in: ['ACTIVE', 'DELETED'] },
        },
        select: {
          id: true,
          collectionId: true,
          propertyId: true,
          status: true,
          publishedAt: true,
          expiresAt: true,
        },
        orderBy: [{ publishedAt: 'asc' }, { id: 'asc' }],
      }),
    ]);
    const storyIds = stories.map((s) => s.id);
    const [views, events] = storyIds.length
      ? await Promise.all([
          this.prisma.storyView.groupBy({
            by: ['storyId'],
            where: { storyId: { in: storyIds } },
            _count: { _all: true },
          }),
          this.prisma.storyEvent.groupBy({
            by: ['storyId', 'kind'],
            where: {
              storyId: { in: storyIds },
              kind: { in: ['INTERESTED', 'VIEWING_REQUESTED', ...INQUIRY] },
            },
            _count: { _all: true },
          }),
        ])
      : [[], []];
    const viewsOf = new Map(views.map((v) => [v.storyId, v._count._all]));
    const eventsOf = (storyId: string, kinds: StoryEventKind[]) =>
      events
        .filter((e) => e.storyId === storyId && kinds.includes(e.kind))
        .reduce((n, e) => n + e._count._all, 0);

    const order = new Map(ids.map((id, i) => [id, i]));
    return collections
      .sort((a, b) => (order.get(a.id) ?? 0) - (order.get(b.id) ?? 0))
      .map((c) => {
        const own = stories.filter((s) => s.collectionId === c.id);
        const list: CollectionStoryView[] = own.map((s) => ({
          id: s.id,
          propertyId: s.propertyId,
          state:
            s.status === 'DELETED'
              ? 'DELETED'
              : s.expiresAt.getTime() > now.getTime()
                ? 'LIVE'
                : 'ENDED',
          views: viewsOf.get(s.id) ?? 0,
          interested: eventsOf(s.id, ['INTERESTED']),
        }));
        return {
          id: c.id,
          title: c.title ?? '',
          publishedAt: c.publishedAt!.toISOString(),
          campaignId: c.campaignId,
          views: list.reduce((n, s) => n + s.views, 0),
          interested: list.reduce((n, s) => n + s.interested, 0),
          inquiries: own.reduce((n, s) => n + eventsOf(s.id, INQUIRY), 0),
          viewings: own.reduce(
            (n, s) => n + eventsOf(s.id, ['VIEWING_REQUESTED']),
            0,
          ),
          stories: list,
        };
      });
  }
}
