import type { StoryOverlay } from '../templates/template.rules';
import { ApiProperty } from '@nestjs/swagger';
import { IsISO8601 } from 'class-validator';

import { PublishStoryDto } from '../../stories/dto/publish-story.dto';

/**
 * Business Stories F3 «جدولة»: the publish body, plus when. Everything is
 * checked now and again at `publishAt`; the audience is worked out then.
 */
export class ScheduleStoryDto extends PublishStoryDto {
  @ApiProperty({
    description:
      'When it goes live, ISO 8601 (stored UTC). 5 minutes to 30 days ahead',
    example: '2026-12-22T16:00:00.000Z',
  })
  @IsISO8601({ strict: true }, { message: 'وقت النشر غير صالح' })
  publishAt!: string;
}

/** A new time for a story that's still waiting. */
export class RescheduleStoryDto {
  @ApiProperty({ example: '2026-12-22T16:00:00.000Z' })
  @IsISO8601({ strict: true }, { message: 'وقت النشر غير صالح' })
  publishAt!: string;
}

/** What a scheduled story is published with (StorySchedule.options). */
export interface ScheduleOptions {
  propertyId?: string;
  // The ad was live when scheduled: it must still be live at publish
  // (closed with a deal since would make it a «تم البيع» story)
  listingActive?: boolean;
  audience?: PublishStoryDto['audience'];
  poll?: PublishStoryDto['poll'];
  questionsEnabled?: boolean;
  priceDrop?: boolean;
  // B8: the rent a year, worked out when scheduled (the ad is checked again
  // at publish: still the author's live sale ad)
  investment?: { annualRent: number };
  // F4: the template drawn over it (cleaned when scheduled)
  overlay?: StoryOverlay;
  // B7: when it goes live, a public copy is added for this many hours later
  earlyAccessHours?: PublishStoryDto['earlyAccessHours'];
}

/** One story in «مجدولة»: waiting, or failed with why. */
export interface ScheduledStoryDto {
  id: string;
  status: 'SCHEDULED' | 'FAILED';
  publishAt: string;
  mediaType: 'IMAGE' | 'VIDEO';
  // A still to show (the photo, or the video's poster); null once failed
  // (its files are gone)
  previewUrl: string | null;
  previewUrlExpiresAt: string | null;
  caption: string | null;
  // What it will be published with, for the row's icons
  linked: boolean;
  private: boolean;
  poll: boolean;
  questions: boolean;
  priceDrop: boolean;
  // B8: it has «فرصة استثمارية» figures
  investment: boolean;
  // B7: it goes live with «وصول مبكر» (a copy for everyone follows)
  earlyAccess: boolean;
  // B7: it is the public copy of an early-access story
  publicCopy: boolean;
  failure: { reason: string; message: string } | null;
}

export interface ScheduledStoriesDto {
  items: ScheduledStoryDto[];
  limits: {
    maxScheduled: number;
    maxDaysAhead: number;
    minLeadMinutes: number;
  };
}
