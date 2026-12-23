import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import { type CampaignStatus, Prisma } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { CompanyClientsService } from '../../company-clients/company-clients.service';
import { StoriesMediaService } from '../../stories/stories-media.service';
import type { StoryAudienceDto } from '../audience/story-audience.dto';
import {
  assertCampaignDates,
  CAMPAIGN_LIMITS,
  CAMPAIGN_TEXT,
} from './campaign.rules';
import {
  ACTIONS_OF,
  type CampaignAction,
  nextStatus,
  STATE_TEXT,
} from './campaign-states';
import type {
  CampaignFieldsDto,
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/campaigns.dto';

// The stories a campaign shows: live, ended (in the archive) and waiting.
// Deleted, failed and still-uploading ones are not its stories
const SHOWN_STATUSES = ['ACTIVE', 'SCHEDULED'] as const;

const CAMPAIGN_SELECT = {
  id: true,
  name: true,
  description: true,
  audienceSpec: true,
  startsAt: true,
  endsAt: true,
  status: true,
  propertyIds: true,
  createdAt: true,
  updatedAt: true,
  _count: {
    select: { stories: { where: { status: { in: [...SHOWN_STATUSES] } } } },
  },
} satisfies Prisma.CampaignSelect;
type CampaignRow = Prisma.CampaignGetPayload<{
  select: typeof CAMPAIGN_SELECT;
}>;

const STORY_SELECT = {
  id: true,
  status: true,
  mediaType: true,
  mediaKey: true,
  posterKey: true,
  mediaBucket: true,
  mediaRegion: true,
  mediaDeletedAt: true,
  caption: true,
  publishedAt: true,
  publishAt: true,
  expiresAt: true,
} satisfies Prisma.StorySelect;
type StoryRow = Prisma.StoryGetPayload<{ select: typeof STORY_SELECT }>;

export interface CampaignListingView {
  id: string;
  type: string;
  category: string;
  location: string;
  coverUrl: string | null;
  // Closed (or no longer the business's): flagged in the campaign
  active: boolean;
}

export interface CampaignView {
  id: string;
  name: string;
  description: string | null;
  status: CampaignStatus;
  // E3: what the business can do now («تشغيل»، «إيقاف مؤقت»…)
  actions: CampaignAction[];
  audience: StoryAudienceDto | null;
  startsAt: string | null;
  endsAt: string | null;
  listings: CampaignListingView[];
  storyCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface CampaignStoryView {
  id: string;
  // LIVE: in its 24 hours; ENDED: past them (the author's archive);
  // SCHEDULED: waiting for publishAt (F3)
  state: 'LIVE' | 'ENDED' | 'SCHEDULED';
  mediaType: 'IMAGE' | 'VIDEO';
  previewUrl: string | null;
  previewUrlExpiresAt: string | null;
  caption: string | null;
  publishedAt: string | null;
  publishAt: string | null;
}

export interface CampaignDetailView extends CampaignView {
  stories: CampaignStoryView[];
}

const LISTING_SELECT = {
  id: true,
  identityId: true,
  type: true,
  category: true,
  location: true,
  images: true,
  status: true,
} satisfies Prisma.PropertySelect;
type ListingRow = Prisma.PropertyGetPayload<{ select: typeof LISTING_SELECT }>;

/** Waiting ones first (soonest first), then the newest published. */
const byShownOrder = (a: StoryRow, b: StoryRow) => {
  const aWaits = a.status === 'SCHEDULED';
  const bWaits = b.status === 'SCHEDULED';
  if (aWaits !== bWaits) return aWaits ? -1 : 1;
  if (aWaits) {
    return (a.publishAt?.getTime() ?? 0) - (b.publishAt?.getTime() ?? 0);
  }
  return (b.publishedAt?.getTime() ?? 0) - (a.publishedAt?.getTime() ?? 0);
};

/** The audience as kept: none for everyone (a story's own default). */
const specOf = (
  audience: StoryAudienceDto | null | undefined,
): Prisma.InputJsonObject | null => {
  if (!audience || audience.mode === 'EVERYONE') return null;
  // D2's picked matches belong to one story's listing, not to a campaign
  const rest: Partial<StoryAudienceDto> = { ...audience };
  delete rest.match;
  return JSON.parse(JSON.stringify(rest)) as Prisma.InputJsonObject;
};

const dateOf = (value: string | null | undefined) =>
  value === undefined ? undefined : value === null ? null : new Date(value);

/**
 * Business Stories E1 «الحملات»: a company's or office's campaigns, each
 * grouping its own listings and stories under one marketing effort. Every
 * query is scoped to the business persona: another business's campaign is
 * never found (404). A story joins a campaign at publish (campaignFor).
 */
@Injectable()
export class CampaignsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly clients: CompanyClientsService,
    private readonly media: StoriesMediaService,
  ) {}

  async list(businessId: string): Promise<CampaignView[]> {
    await this.clients.companyOf(businessId);
    const rows = await this.prisma.campaign.findMany({
      where: { businessIdentityId: businessId },
      select: CAMPAIGN_SELECT,
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
    });
    const listings = await this.listingsOf(
      businessId,
      rows.flatMap((r) => r.propertyIds),
    );
    return rows.map((r) => this.toView(r, listings));
  }

  async get(
    businessId: string,
    id: string,
    now = new Date(),
  ): Promise<CampaignDetailView> {
    await this.ownCampaign(businessId, id);
    const row = await this.prisma.campaign.findUniqueOrThrow({
      where: { id },
      select: CAMPAIGN_SELECT,
    });
    const [listings, stories] = await Promise.all([
      this.listingsOf(businessId, row.propertyIds),
      this.prisma.story.findMany({
        where: {
          campaignId: id,
          identityId: businessId,
          status: { in: [...SHOWN_STATUSES] },
        },
        select: STORY_SELECT,
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: CAMPAIGN_LIMITS.maxStoriesShown,
      }),
    ]);
    return {
      ...this.toView(row, listings),
      stories: await Promise.all(
        [...stories].sort(byShownOrder).map((s) => this.storyView(s, now)),
      ),
    };
  }

  async create(
    businessId: string,
    dto: CreateCampaignDto,
  ): Promise<CampaignDetailView> {
    await this.clients.companyOf(businessId);
    const open = await this.prisma.campaign.count({
      where: { businessIdentityId: businessId, status: { not: 'ARCHIVED' } },
    });
    if (open >= CAMPAIGN_LIMITS.maxCampaigns) {
      throw new BadRequestException(CAMPAIGN_TEXT.tooMany);
    }
    const startsAt = dateOf(dto.startsAt) ?? null;
    const endsAt = dateOf(dto.endsAt) ?? null;
    assertCampaignDates(startsAt, endsAt);
    const propertyIds = await this.checkedListings(
      businessId,
      dto.propertyIds ?? [],
      [],
    );
    const spec = specOf(dto.audience);
    const row = await this.prisma.campaign.create({
      data: {
        businessIdentityId: businessId,
        name: dto.name,
        description: dto.description?.trim() || null,
        propertyIds,
        ...(spec ? { audienceSpec: spec } : {}),
        startsAt,
        endsAt,
      },
      select: { id: true },
    });
    return this.get(businessId, row.id);
  }

  async update(
    businessId: string,
    id: string,
    dto: UpdateCampaignDto,
  ): Promise<CampaignDetailView> {
    const current = await this.ownCampaign(businessId, id);
    if (current.status === 'ARCHIVED') {
      throw new BadRequestException(STATE_TEXT.archived);
    }
    const startsAt = dateOf(dto.startsAt);
    const endsAt = dateOf(dto.endsAt);
    assertCampaignDates(
      startsAt === undefined ? current.startsAt : startsAt,
      endsAt === undefined ? current.endsAt : endsAt,
    );
    const propertyIds =
      dto.propertyIds === undefined
        ? undefined
        : await this.checkedListings(
            businessId,
            dto.propertyIds,
            current.propertyIds,
          );
    await this.prisma.campaign.update({
      where: { id },
      data: {
        ...(dto.name !== undefined ? { name: dto.name } : {}),
        ...(dto.description !== undefined
          ? { description: dto.description?.trim() || null }
          : {}),
        ...(propertyIds !== undefined ? { propertyIds } : {}),
        ...(dto.audience !== undefined
          ? { audienceSpec: this.audienceData(dto) }
          : {}),
        ...(startsAt !== undefined ? { startsAt } : {}),
        ...(endsAt !== undefined ? { endsAt } : {}),
      },
    });
    return this.get(businessId, id);
  }

  /**
   * Deletes the campaign only: its stories keep running, unlinked (a
   * paused one's are shown again first).
   */
  async remove(businessId: string, id: string): Promise<void> {
    await this.ownCampaign(businessId, id);
    await this.prisma.$transaction(async (tx) => {
      await tx.story.updateMany({
        where: { campaignId: id, campaignPausedAt: { not: null } },
        data: { campaignPausedAt: null },
      });
      await tx.campaign.delete({ where: { id } });
    });
  }

  /**
   * E3: «تشغيل»، «إيقاف مؤقت»، «استئناف»، «إنهاء»، «أرشفة». 400 when its
   * state doesn't offer it; 409 when it changed meanwhile (the cron, or
   * another device).
   */
  async act(
    businessId: string,
    id: string,
    action: CampaignAction,
    now = new Date(),
  ): Promise<CampaignDetailView> {
    const current = await this.ownCampaign(businessId, id);
    const to = nextStatus(action, current, now);
    const moved = await moveCampaign(this.prisma, id, current.status, to, now);
    if (!moved) {
      throw new ConflictException(
        'تغيّرت حالة الحملة، حدّث الصفحة وحاول مجدداً',
      );
    }
    return this.get(businessId, id, now);
  }

  private audienceData(dto: CampaignFieldsDto) {
    const spec = specOf(dto.audience);
    return spec ?? Prisma.DbNull;
  }

  /** 404 unless it is this business's (archived ones too: they're its own). */
  private async ownCampaign(businessId: string, id: string) {
    await this.clients.companyOf(businessId);
    const row = await this.prisma.campaign.findFirst({
      where: { id, businessIdentityId: businessId },
      select: {
        id: true,
        status: true,
        startsAt: true,
        endsAt: true,
        propertyIds: true,
      },
    });
    if (!row) throw new NotFoundException(CAMPAIGN_TEXT.notFound);
    return row;
  }

  /**
   * The listings asked for, in order and once each: new ones must be the
   * business's own active ads; ones already in the campaign may stay
   * after they close (they're shown flagged).
   */
  private async checkedListings(
    businessId: string,
    asked: string[],
    kept: string[],
  ): Promise<string[]> {
    const ids = [...new Set(asked)];
    const added = ids.filter((id) => !kept.includes(id));
    if (added.length > 0) {
      const own = await this.prisma.property.count({
        where: { id: { in: added }, identityId: businessId, status: 'ACTIVE' },
      });
      if (own !== added.length) {
        throw new BadRequestException(CAMPAIGN_TEXT.listing);
      }
    }
    return ids;
  }

  private async listingsOf(
    businessId: string,
    ids: string[],
  ): Promise<Map<string, ListingRow>> {
    const unique = [...new Set(ids)];
    if (unique.length === 0) return new Map();
    const rows = await this.prisma.property.findMany({
      where: { id: { in: unique }, identityId: businessId },
      select: LISTING_SELECT,
    });
    return new Map(rows.map((r) => [r.id, r]));
  }

  private toView(
    row: CampaignRow,
    listings: Map<string, ListingRow>,
  ): CampaignView {
    return {
      id: row.id,
      name: row.name,
      description: row.description,
      status: row.status,
      actions: ACTIONS_OF[row.status],
      audience: (row.audienceSpec as StoryAudienceDto | null) ?? null,
      startsAt: row.startsAt?.toISOString() ?? null,
      endsAt: row.endsAt?.toISOString() ?? null,
      // A deleted ad is left out
      listings: row.propertyIds.flatMap((id) => {
        const p = listings.get(id);
        return p
          ? [
              {
                id: p.id,
                type: p.type,
                category: p.category,
                location: p.location,
                coverUrl: p.images[0] ?? null,
                active: p.status === 'ACTIVE',
              },
            ]
          : [];
      }),
      storyCount: row._count.stories,
      createdAt: row.createdAt.toISOString(),
      updatedAt: row.updatedAt.toISOString(),
    };
  }

  private async storyView(
    row: StoryRow,
    now: Date,
  ): Promise<CampaignStoryView> {
    const waiting = row.status === 'SCHEDULED';
    // Hourly links (as the archive's): the author only
    const links = row.mediaDeletedAt
      ? null
      : await this.media.linksFor(row, now, { afterExpiry: true });
    return {
      id: row.id,
      state: waiting
        ? 'SCHEDULED'
        : row.expiresAt.getTime() > now.getTime()
          ? 'LIVE'
          : 'ENDED',
      mediaType: row.mediaType,
      previewUrl: links
        ? row.mediaType === 'VIDEO'
          ? links.posterUrl
          : links.mediaUrl
        : null,
      previewUrlExpiresAt: links ? links.urlExpiresAt.toISOString() : null,
      caption: row.caption,
      publishedAt: row.publishedAt?.toISOString() ?? null,
      publishAt: waiting ? (row.publishAt?.toISOString() ?? null) : null,
    };
  }
}

/**
 * E3: moves a campaign from one state to another, only if it is still in
 * `from`; pausing hides its stories from everyone but its author and holds
 * its scheduled ones, leaving PAUSED shows them again. True when it moved.
 * Used by the business's actions and by the cron.
 */
export async function moveCampaign(
  prisma: PrismaService,
  id: string,
  from: CampaignStatus,
  to: CampaignStatus,
  now: Date,
): Promise<boolean> {
  return prisma.$transaction(async (tx) => {
    const moved = await tx.campaign.updateMany({
      where: { id, status: from },
      data: { status: to },
    });
    if (moved.count === 0) return false;
    if (to === 'PAUSED') {
      await tx.story.updateMany({
        where: { campaignId: id, campaignPausedAt: null },
        data: { campaignPausedAt: now },
      });
    } else if (from === 'PAUSED') {
      await tx.story.updateMany({
        where: { campaignId: id, campaignPausedAt: { not: null } },
        data: { campaignPausedAt: null },
      });
    }
    return true;
  });
}
