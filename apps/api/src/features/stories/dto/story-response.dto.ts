import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';

export class StoryUploadTargetDto {
  @ApiProperty({ enum: ['PUT'] })
  method: 'PUT';

  @ApiProperty({ description: 'Presigned S3 URL (short-lived)' })
  url: string;

  @ApiProperty({
    description: 'Send exactly these headers; they are part of the signature',
    type: 'object',
    additionalProperties: { type: 'string' },
  })
  headers: Record<string, string>;
}

export class StoryUploadSlotDto {
  @ApiProperty()
  storyId: string;

  @ApiProperty({ description: 'When the upload URL stops working' })
  uploadUrlExpiresAt: string;

  @ApiProperty({ description: 'Publish before this, or the slot is abandoned' })
  publishBefore: string;

  @ApiProperty({ type: StoryUploadTargetDto })
  media: StoryUploadTargetDto;

  @ApiPropertyOptional({
    type: StoryUploadTargetDto,
    description: 'Video only: where the poster goes',
  })
  poster?: StoryUploadTargetDto;
}

/** Business Stories B8 «فرصة استثمارية»: estimates, never guaranteed. */
export class StoryInvestmentFiguresDto {
  @ApiProperty({ description: "Expected rent a year, KWD (the author's)" })
  annualRent: number;

  @ApiProperty({
    nullable: true,
    description:
      'Gross yearly yield in percent (one decimal, rounded down) from annualRent and the card price; null without a price',
  })
  yieldPct: number | null;

  @ApiProperty({ description: 'Always true: shown as «تقديري»' })
  isEstimate: true;
}

export class StoryPropertyLinkDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  type: string;

  @ApiProperty()
  category: string;

  @ApiProperty()
  location: string;

  @ApiProperty({ nullable: true })
  coverUrl: string | null;

  // The listing card (Business Stories B1): only sent while the
  // `business-stories` flag is on for the caller (StoryListingCardsService)
  @ApiPropertyOptional({ nullable: true, description: 'KWD' })
  price?: number | null;

  @ApiPropertyOptional({ nullable: true, description: 'Square metres' })
  areaSize?: number | null;

  @ApiPropertyOptional({ nullable: true })
  beds?: number | null;

  @ApiPropertyOptional({ nullable: true })
  baths?: number | null;

  // Business Stories B5, flag on only: on a live «تخفيض السعر» story, the
  // price before the drop, while today's is still no higher than then
  @ApiPropertyOptional({ description: 'KWD' })
  oldPrice?: number;

  // Business Stories B8, flag on only: a «فرصة استثمارية» story's figures
  @ApiPropertyOptional({ type: () => StoryInvestmentFiguresDto })
  investment?: StoryInvestmentFiguresDto;

  // Business Stories B6, flag on only: the listing is no longer on the
  // market (sent without its price)
  @ApiPropertyOptional({
    enum: ['SOLD', 'RENTED', 'EXCHANGED', 'UNAVAILABLE'],
  })
  closed?: 'SOLD' | 'RENTED' | 'EXCHANGED' | 'UNAVAILABLE';
}

export class StoryAuthorDto {
  @ApiProperty()
  identityId: string;

  @ApiProperty({ enum: ['COMPANY', 'OFFICE'] })
  type: 'COMPANY' | 'OFFICE';

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true })
  logoUrl: string | null;

  @ApiProperty()
  isVerified: boolean;

  @ApiProperty({
    nullable: true,
    description: "A company's specialty, or «مكتب عقاري» for an office",
  })
  subtitle: string | null;
}

export class ViewerStoryDto {
  @ApiProperty()
  id: string;

  // Business Stories F4, flag on only: «قالب» over the story
  @ApiPropertyOptional({ type: () => StoryOverlayViewDto })
  overlay?: StoryOverlayViewDto;

  @ApiProperty({ enum: ['IMAGE', 'VIDEO'] })
  mediaType: 'IMAGE' | 'VIDEO';

  @ApiProperty({ description: 'Signed, short-lived link' })
  mediaUrl: string;

  @ApiProperty({ nullable: true })
  posterUrl: string | null;

  @ApiProperty({ description: 'When mediaUrl / posterUrl stop working' })
  urlExpiresAt: string;

  @ApiProperty({ nullable: true })
  width: number | null;

  @ApiProperty({ nullable: true })
  height: number | null;

  @ApiProperty({ nullable: true })
  durationMs: number | null;

  @ApiProperty({ nullable: true })
  caption: string | null;

  @ApiProperty({ type: StoryPropertyLinkDto, nullable: true })
  property: StoryPropertyLinkDto | null;

  @ApiProperty()
  publishedAt: string;

  @ApiProperty()
  expiresAt: string;

  @ApiProperty({ description: 'The viewing profile has seen it' })
  viewed: boolean;

  @ApiPropertyOptional({
    description:
      'Business Stories B7 «وصول مبكر»: on a private story only; a copy goes up for everyone at this time',
  })
  publicAt?: string;
}

/** Business Stories F4: the template drawn over a story (flag on only). */
export class StoryOverlayViewDto {
  @ApiProperty()
  template: string;

  @ApiProperty()
  title: string;

  @ApiPropertyOptional()
  tag?: string;

  @ApiProperty({ enum: ['navy', 'gold', 'red', 'green'] })
  style: 'navy' | 'gold' | 'red' | 'green';

  @ApiProperty({ description: "Show the linked listing's live price" })
  showPrice: boolean;
}

export class AuthorStoryDto extends ViewerStoryDto {
  @ApiProperty({
    description: 'Distinct viewer profiles (recorded from phase 2)',
  })
  viewCount: number;

  @ApiPropertyOptional({
    enum: ['ALL_CLIENTS', 'SELECTED'],
    description:
      'Business Stories A1: only on a private story (absent = everyone)',
  })
  audience?: 'ALL_CLIENTS' | 'SELECTED';

  @ApiPropertyOptional({
    description: 'Private story: how many people it was published for',
  })
  audienceCount?: number;
}

export class StoryAuthorStoriesDto {
  @ApiProperty({ type: StoryAuthorDto })
  author: StoryAuthorDto;

  @ApiProperty()
  followed: boolean;

  @ApiProperty()
  hasUnseen: boolean;

  @ApiProperty({ description: 'Open the viewer here (0 when all are seen)' })
  firstUnseenIndex: number;

  @ApiProperty({ type: [ViewerStoryDto], description: 'Oldest first' })
  stories: ViewerStoryDto[];
}

export class FeedAuthorDto extends StoryAuthorStoriesDto {
  @ApiProperty()
  latestPublishedAt: string;
}

export class StoryRingDto {
  @ApiProperty()
  identityId: string;

  @ApiProperty({ description: 'At least one live story is still unwatched' })
  hasUnseen: boolean;

  @ApiProperty({ description: 'Some watched, with new ones left' })
  partial: boolean;
}

export class StoryRingsDto {
  @ApiProperty({
    type: [StoryRingDto],
    description: 'Only the asked-about profiles with live stories',
  })
  rings: StoryRingDto[];
}

export class StoryFeedDto {
  @ApiProperty({
    description:
      'Shared by every page of one scroll: "seen" is judged as of this time',
  })
  snapshotAt: string;

  @ApiProperty({ type: [FeedAuthorDto] })
  authors: FeedAuthorDto[];

  @ApiPropertyOptional({ nullable: true })
  nextCursor: string | null;
}

export class MyStoriesDto {
  @ApiProperty({ type: [AuthorStoryDto] })
  stories: AuthorStoryDto[];
}

export class StoryViewerDto {
  @ApiProperty()
  identityId: string;

  @ApiProperty({ enum: ['INDIVIDUAL', 'COMPANY', 'OFFICE', 'PROVIDER'] })
  type: 'INDIVIDUAL' | 'COMPANY' | 'OFFICE' | 'PROVIDER';

  @ApiProperty()
  name: string;

  @ApiProperty({ nullable: true })
  avatarUrl: string | null;

  @ApiProperty()
  isVerified: boolean;

  @ApiProperty({ description: 'When this profile first viewed the story' })
  viewedAt: string;
}

export class StoryViewersDto {
  @ApiProperty({
    description:
      'Distinct viewer profiles, without disabled or blocked accounts',
  })
  total: number;

  @ApiProperty({ type: [StoryViewerDto], description: 'Newest first' })
  viewers: StoryViewerDto[];

  @ApiPropertyOptional({ nullable: true })
  nextCursor: string | null;
}

export class StoryArchiveDto {
  @ApiProperty({
    type: [AuthorStoryDto],
    description:
      "The author's own stories of the last 30 days, live and past, newest first",
  })
  stories: AuthorStoryDto[];

  @ApiProperty({ nullable: true })
  nextCursor: string | null;
}

export class StoryHighlightDto {
  @ApiProperty()
  id: string;

  @ApiProperty()
  title: string;

  @ApiProperty({
    nullable: true,
    description: "Its cover: the chosen story's photo or video poster",
  })
  coverUrl: string | null;

  @ApiProperty({ nullable: true })
  coverStoryId: string | null;

  @ApiProperty({ type: [ViewerStoryDto], description: 'In their order' })
  stories: ViewerStoryDto[];
}

export class StoryHighlightsDto {
  @ApiProperty({ type: [StoryHighlightDto], description: 'In their order' })
  highlights: StoryHighlightDto[];
}
