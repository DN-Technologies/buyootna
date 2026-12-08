import {
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  Body,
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
import { RequestDetailsDto } from './details.dto';
import { DetailsService } from './details.service';
import { InterestMineQueryDto } from './interest.dto';
import { InterestService } from './interest.service';

/**
 * Business Stories C1 «مهتم» and C2 «اطلب تفاصيل». 404 while the `business-stories` flag is
 * off for the caller.
 */
@ApiTags('Business Stories: interest')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/stories')
export class InterestController {
  constructor(
    private readonly interest: InterestService,
    private readonly details: DetailsService,
  ) {}

  @Get('interest')
  @ApiOperation({
    summary: 'Which of these stories the active profile tapped «مهتم» on',
  })
  @ApiCommonErrors()
  mine(@CurrentUser() u: RequestUser, @Query() query: InterestMineQueryDto) {
    return this.interest.mine(u, query.storyIds);
  }

  @Post(':id/interest')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      '«مهتم» on a story the profile may see (repeat-safe); opens or moves the business’s lead; 30 an hour',
  })
  @ApiCommonErrors()
  express(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.interest.express(u, id);
  }

  @Delete(':id/interest')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Take back «مهتم» (repeat-safe)' })
  @ApiCommonErrors()
  withdraw(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.interest.withdraw(u, id);
  }

  @Get(':id/interested')
  @ApiOperation({
    summary: '«المهتمون»: who tapped «مهتم» on one of the author’s stories',
  })
  @ApiCommonErrors()
  interested(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.interest.interested(u.identityId, id);
  }

  @Post(':id/details')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      '«اطلب تفاصيل» (C2): one chat message to the business with the story and listing; lead → CONVERSATION; the same request within a minute only returns the chat',
  })
  @ApiCommonErrors()
  requestDetails(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: RequestDetailsDto,
  ) {
    return this.details.request(u, id, dto);
  }
}
