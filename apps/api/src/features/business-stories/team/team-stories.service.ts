import {
  ForbiddenException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { StoryReviewState } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import type { CreateStoryUploadDto } from '../../stories/dto/create-story-upload.dto';
import type { PublishStoryDto } from '../../stories/dto/publish-story.dto';
import type {
  AuthorStoryDto,
  StoryUploadSlotDto,
} from '../../stories/dto/story-response.dto';
import { StoriesService } from '../../stories/stories.service';
import type { TeamPublishDto } from './dto/team.dto';
import { type ReviewHistoryItem, ReviewService } from './review.service';
import { REVIEW_TEXT } from './team.rules';
import { TeamService } from './team.service';

export interface TeamStoryView {
  id: string;
  status: 'PENDING' | 'ACTIVE' | 'SCHEDULED' | 'FAILED';
  mediaType: 'IMAGE' | 'VIDEO';
  caption: string | null;
  publishedAt: string | null;
  expiresAt: string;
  // F2: an editor's draft, with its review steps (reasons included)
  reviewState: StoryReviewState | null;
  history: ReviewHistoryItem[];
}

const DAY_MS = 24 * 3600_000;

/**
 * Business Stories F1: a team member posting for the business. Every call
 * resolves the member first (TeamService.actor); the story is the
 * business's, uploaded and published by the same member, through the same
 * code (and checks) as the owner's: approved provider, subscription,
 * limits, own listing, content filter, the server's file check. A member's
 * story is always for everyone.
 */
@Injectable()
export class TeamStoriesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly stories: StoriesService,
    private readonly team: TeamService,
    private readonly reviews: ReviewService,
  ) {}

  async upload(
    user: RequestUser,
    businessId: string,
    dto: CreateStoryUploadDto,
    now = new Date(),
  ): Promise<StoryUploadSlotDto> {
    await this.team.actor(user, businessId, 'upload');
    const [slot] = await this.stories.createSlots(
      businessId,
      [dto],
      now,
      undefined,
      user.userId,
    );
    return slot;
  }

  async publish(
    user: RequestUser,
    businessId: string,
    storyId: string,
    dto: TeamPublishDto,
    now = new Date(),
  ): Promise<AuthorStoryDto> {
    await this.team.actor(user, businessId, 'publish');
    await this.ownUpload(user, businessId, storyId);
    // Only these two choices: no audience, poll, campaign or other options
    const body: PublishStoryDto = {
      ...(dto.caption !== undefined ? { caption: dto.caption } : {}),
      ...(dto.propertyId ? { propertyId: dto.propertyId } : {}),
    };
    const published = await this.stories.publish(
      storyId,
      businessId,
      body,
      now,
    );
    await this.prisma.story.updateMany({
      where: { id: storyId, publishedByUserId: null },
      data: { publishedByUserId: user.userId },
    });
    return published;
  }

  async remove(
    user: RequestUser,
    businessId: string,
    storyId: string,
    now = new Date(),
  ): Promise<void> {
    const actor = await this.team.actor(user, businessId, 'deleteOwn');
    const status = await this.ownUpload(user, businessId, storyId);
    // F2: an editor deletes a draft of theirs, never a live story
    if (actor.role === 'EDITOR' && status !== 'PENDING') {
      throw new ForbiddenException(REVIEW_TEXT.liveStory);
    }
    await this.stories.remove(storyId, businessId, now);
  }

  /** The member's own stories for this business, the last 24 hours. */
  async mine(
    user: RequestUser,
    businessId: string,
    now = new Date(),
  ): Promise<TeamStoryView[]> {
    await this.team.actor(user, businessId, 'listOwn');
    const rows = await this.prisma.story.findMany({
      where: {
        identityId: businessId,
        createdByUserId: user.userId,
        createdAt: { gt: new Date(now.getTime() - 4 * DAY_MS) },
        OR: [
          { status: { in: ['ACTIVE', 'SCHEDULED'] }, expiresAt: { gt: now } },
          // F2: drafts in review or sent back, and recent rejections
          {
            status: 'PENDING',
            reviewState: { not: null },
            expiresAt: { gt: now },
          },
          { status: 'FAILED', reviewState: 'REJECTED' },
        ],
      },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      take: 50,
      select: {
        id: true,
        status: true,
        mediaType: true,
        caption: true,
        publishedAt: true,
        expiresAt: true,
        reviewState: true,
      },
    });
    const history = await this.reviews.history(
      rows.filter((r) => r.reviewState).map((r) => r.id),
      user.userId,
    );
    return rows.map((r) => ({
      id: r.id,
      status: r.status as TeamStoryView['status'],
      mediaType: r.mediaType,
      caption: r.caption,
      publishedAt: r.publishedAt?.toISOString() ?? null,
      expiresAt: r.expiresAt.toISOString(),
      reviewState: r.reviewState,
      history: history.get(r.id) ?? [],
    }));
  }

  /** The business's story, uploaded by this member (else 404). */
  private async ownUpload(
    user: RequestUser,
    businessId: string,
    storyId: string,
  ) {
    const story = await this.prisma.story.findFirst({
      where: {
        id: storyId,
        identityId: businessId,
        createdByUserId: user.userId,
      },
      select: { status: true },
    });
    if (!story) throw new NotFoundException();
    return story.status;
  }
}
