import {
  Controller,
  Get,
  Param,
  ParseUUIDPipe,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { MatchingService } from './matching.service';

/**
 * Business Stories D2 «عملاء مطابقون». A story is sent to them with
 * `audience.match`. 404 while the `business-stories` flag is off for the
 * caller.
 */
@ApiTags('Business Stories: matching')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/listings')
export class MatchingController {
  constructor(private readonly matching: MatchingService) {}

  @Get(':id/matches')
  @ApiOperation({
    summary:
      'Your clients one of your live ads suits, best first, each with the criteria met and not',
  })
  @ApiCommonErrors()
  matches(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.matching.forListing(u.identityId, id);
  }
}
