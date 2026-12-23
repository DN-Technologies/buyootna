import { Injectable } from '@nestjs/common';

import { PrismaService } from '../../core/prisma/prisma.service';
import { StorageService } from '../../core/storage/storage.service';
import { CreateStoryUploadDto } from './dto/create-story-upload.dto';
import { PublishStoryDto } from './dto/publish-story.dto';
import { RecordStoryViewsDto } from './dto/record-story-views.dto';
import type {
  CreateStoryHighlightDto,
  UpdateStoryHighlightDto,
} from './dto/story-highlight.dto';
import type {
  AuthorStoryDto,
  MyStoriesDto,
  StoryArchiveDto,
  StoryAuthorStoriesDto,
  StoryRingsDto,
  StoryHighlightDto,
  StoryHighlightsDto,
  StoryUploadSlotDto,
  StoryViewersDto,
} from './dto/story-response.dto';
import { StoryViewersQueryDto } from './dto/story-viewers-query.dto';
import { StoriesHighlights } from './stories-highlights';
import { StoriesMediaService } from './stories-media.service';
import {
  type MediaCheck,
  StoriesPublishing,
  type UploadedStory,
} from './stories-publishing';
import type { StoryLocation } from './stories-media.service';
import { StoriesReads } from './stories-reads';
import { StoriesViews } from './stories-views';

export { deletedRowKeptUntil } from './stories.rules';

/**
 * Stories, as the controller uses them. The work lives in three parts:
 *  - StoriesPublishing: upload slots, publishing after the server's file
 *    check, deleting (stories-publishing.ts);
 *  - StoriesReads: the author's own stories and one author's
 *    (stories-reads.ts);
 *  - StoriesViews: recording views and the author's viewer list
 *    (stories-views.ts);
 *  - StoriesHighlights: the author's 30-day archive and its highlights
 *    (stories-highlights.ts).
 * Shared rules (who may post, limits, the profile lock) are in
 * stories.rules.ts and the error answers in stories.errors.ts. The feed is
 * StoriesFeedService.
 */
@Injectable()
export class StoriesService {
  private readonly reads: StoriesReads;
  private readonly views: StoriesViews;
  private readonly publishing: StoriesPublishing;
  private readonly highlights: StoriesHighlights;

  constructor(
    prisma: PrismaService,
    media: StoriesMediaService,
    storage: StorageService,
  ) {
    this.reads = new StoriesReads(prisma, media);
    this.views = new StoriesViews(prisma);
    this.publishing = new StoriesPublishing(prisma, media, storage, this.reads);
    this.highlights = new StoriesHighlights(prisma, media);
  }

  createUpload(
    identityId: string,
    dto: CreateStoryUploadDto,
    now = new Date(),
  ): Promise<StoryUploadSlotDto> {
    return this.publishing.createUpload(identityId, dto, now);
  }

  /** Several upload slots at once, for a collection (Business Stories F5). */
  createSlots(...args: Parameters<StoriesPublishing['createSlots']>) {
    return this.publishing.createSlots(...args);
  }

  publish(
    id: string,
    identityId: string,
    dto: PublishStoryDto,
    now = new Date(),
    // Business Stories F2: an editor's draft, published by its approval
    review?: { byUserId: string },
  ): Promise<AuthorStoryDto> {
    return this.publishing.publish(id, identityId, dto, now, review);
  }

  remove(id: string, identityId: string, now = new Date()): Promise<void> {
    return this.publishing.remove(id, identityId, now);
  }

  /**
   * Business Stories F3: the file check publish runs, for a story being
   * scheduled (its media is checked when scheduled, not at publishAt).
   */
  verifyUploadedMedia(
    story: UploadedStory,
    now = new Date(),
  ): Promise<MediaCheck> {
    return this.publishing.verifyUploadedMedia(story, now);
  }

  /** F3: a cancelled or failed scheduled story's files, now if possible. */
  deleteMediaNow(
    id: string,
    keys: string[],
    location: StoryLocation | null,
    now = new Date(),
  ): Promise<void> {
    return this.publishing.deleteMediaNow(id, keys, now, location);
  }

  findMine(identityId: string, now = new Date()): Promise<MyStoriesDto> {
    return this.reads.findMine(identityId, now);
  }

  findByAuthor(
    viewer: { identityId: string; userId: string },
    authorId: string,
    now = new Date(),
  ): Promise<StoryAuthorStoriesDto> {
    return this.reads.findByAuthor(viewer, authorId, now);
  }

  findRings(
    viewer: { identityId: string; userId: string },
    authorIds: string[],
    now = new Date(),
  ): Promise<StoryRingsDto> {
    return this.reads.findRings(viewer, authorIds, now);
  }

  recordViews(
    viewer: { identityId: string; userId: string },
    dto: RecordStoryViewsDto,
    now = new Date(),
  ): Promise<void> {
    return this.views.record(viewer, dto, now);
  }

  viewers(
    id: string,
    identityId: string,
    query: StoryViewersQueryDto,
  ): Promise<StoryViewersDto> {
    return this.views.viewers(id, identityId, query);
  }

  archive(
    identityId: string,
    cursor?: string,
    now = new Date(),
  ): Promise<StoryArchiveDto> {
    return this.highlights.archive(identityId, cursor, now);
  }

  myHighlights(
    identityId: string,
    now = new Date(),
  ): Promise<StoryHighlightsDto> {
    return this.highlights.mine(identityId, now);
  }

  authorHighlights(
    viewerUserId: string,
    authorId: string,
    now = new Date(),
  ): Promise<StoryHighlightsDto> {
    return this.highlights.byAuthor(viewerUserId, authorId, now);
  }

  createHighlight(
    identityId: string,
    dto: CreateStoryHighlightDto,
    now = new Date(),
  ): Promise<StoryHighlightDto> {
    return this.highlights.create(identityId, dto, now);
  }

  updateHighlight(
    identityId: string,
    id: string,
    dto: UpdateStoryHighlightDto,
    now = new Date(),
  ): Promise<StoryHighlightDto> {
    return this.highlights.update(identityId, id, dto, now);
  }

  removeHighlight(identityId: string, id: string): Promise<void> {
    return this.highlights.remove(identityId, id);
  }

  reorderHighlights(identityId: string, ids: string[]): Promise<void> {
    return this.highlights.reorder(identityId, ids);
  }
}
