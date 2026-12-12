import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { PollsService } from './polls.service';
import {
  PollVoteDto,
  PollVotersQueryDto,
  PollsQueryDto,
} from './story-poll.dto';

/**
 * Business Stories B2 «استطلاع». 404 while the `business-stories` flag is
 * off for the caller.
 */
@ApiTags('Business Stories: polls')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/stories')
export class PollsController {
  constructor(private readonly polls: PollsService) {}

  @Get('polls')
  @ApiOperation({
    summary:
      'The polls on these stories the active profile may see: its vote, and the results where it may see them',
  })
  @ApiCommonErrors()
  forStories(@CurrentUser() u: RequestUser, @Query() query: PollsQueryDto) {
    return this.polls.forStories(u, query.storyIds);
  }

  @Post(':id/poll/votes')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Vote once on a story’s poll (repeat-safe: a vote never changes); returns the poll',
  })
  @ApiCommonErrors()
  vote(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PollVoteDto,
  ) {
    return this.polls.vote(u, id, dto.option);
  }

  @Get(':id/poll/voters')
  @ApiOperation({
    summary: 'Who voted on one of the author’s polls, and for what (paged)',
  })
  @ApiCommonErrors()
  voters(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Query() query: PollVotersQueryDto,
  ) {
    return this.polls.voters(u.identityId, id, query);
  }
}
