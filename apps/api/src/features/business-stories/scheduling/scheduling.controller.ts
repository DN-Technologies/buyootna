import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { RescheduleStoryDto, ScheduleStoryDto } from './schedule.dto';
import { ScheduledStoriesService } from './scheduled-stories.service';

/**
 * Business Stories F3 «جدولة». 404 while the `business-stories` flag is off
 * for the caller.
 */
@ApiTags('Business Stories: scheduled stories')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/stories')
export class SchedulingController {
  constructor(private readonly scheduled: ScheduledStoriesService) {}

  @Get('scheduled')
  @ApiOperation({
    summary:
      'Your scheduled stories, soonest first, and those that failed in the last day (with why)',
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser) {
    return this.scheduled.list(u);
  }

  @Post(':id/schedule')
  @ApiOperation({
    summary:
      'Schedule an uploaded story instead of publishing it: the publish body plus publishAt (5 minutes to 30 days ahead). Checked now and again at publishAt; the audience is worked out then',
  })
  @ApiCommonErrors()
  schedule(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ScheduleStoryDto,
  ) {
    return this.scheduled.schedule(u, id, dto);
  }

  @Patch(':id/schedule')
  @ApiOperation({ summary: 'Move a waiting story to another time' })
  @ApiCommonErrors()
  reschedule(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RescheduleStoryDto,
  ) {
    return this.scheduled.reschedule(u, id, dto);
  }

  @Delete(':id/schedule')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiOperation({
    summary:
      'Cancel a waiting story (deleted with its files), or take a failed one off the list',
  })
  @ApiCommonErrors()
  cancel(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.scheduled.cancel(u, id);
  }
}
