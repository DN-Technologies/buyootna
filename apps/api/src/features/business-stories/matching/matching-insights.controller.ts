import { Controller, Get, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { MatchingInsightsService } from './matching-insights.service';

/**
 * Business Stories D3 «المطابقة»: the active business's own ads only. 404
 * while the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: matching')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/matching-insights')
export class MatchingInsightsController {
  constructor(private readonly insights: MatchingInsightsService) {}

  @Get()
  @ApiOperation({
    summary:
      'Per ad: how many of your clients it suits now and on what, and what stories sent to its matches brought in the last 30 days (counts of people, no names)',
  })
  @ApiCommonErrors()
  get(@CurrentUser() u: RequestUser) {
    return this.insights.forBusiness(u.identityId);
  }
}
