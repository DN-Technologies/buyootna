import {
  Body,
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { BookViewingDto, SetViewingAvailabilityDto } from './viewings.dto';
import { ViewingsService } from './viewings.service';
import { TracksFeature } from '../../analytics/events/tracks-feature';

/**
 * Business Stories B3 «حجز معاينة». 404 while the `business-stories` flag
 * is off for the caller.
 */
@ApiTags('Business Stories: viewings')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories')
export class ViewingsController {
  constructor(private readonly viewings: ViewingsService) {}

  @Get('viewings/availability')
  @ApiOperation({ summary: 'The profile’s weekly viewing hours (Kuwait time)' })
  @ApiCommonErrors()
  availability(@CurrentUser() u: RequestUser) {
    return this.viewings.availability(u);
  }

  @Put('viewings/availability')
  @TracksFeature('viewing_hours')
  @ApiOperation({
    summary: 'Replace the weekly viewing hours (none = no booking, chat only)',
  })
  @ApiCommonErrors()
  setAvailability(
    @CurrentUser() u: RequestUser,
    @Body() dto: SetViewingAvailabilityDto,
  ) {
    return this.viewings.setAvailability(u, dto);
  }

  @Get('stories/:id/viewing-slots')
  @ApiOperation({
    summary: 'Free viewing slots of the story’s business for 14 days',
  })
  @ApiCommonErrors()
  slots(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.viewings.slots(u, id);
  }

  @Post('stories/:id/viewings')
  @ApiOperation({
    summary:
      'Book a free slot: a chat appointment the business accepts; lead → VIEWING_REQUESTED',
  })
  @ApiCommonErrors()
  book(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: BookViewingDto,
  ) {
    return this.viewings.book(u, id, dto.scheduledAt);
  }
}
