import {
  Body,
  Controller,
  HttpCode,
  HttpStatus,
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
import { AudiencePreviewService } from './audience-preview.service';
import { StoryAudienceDto } from './story-audience.dto';

/**
 * Business Stories A5: who a private story would reach, before publishing.
 * 404 while the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: audience')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/audience')
export class AudiencePreviewController {
  constructor(private readonly audience: AudiencePreviewService) {}

  @Post('preview')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Who would see a story with this audience now: total, by source, the people with why, excluded, outside the app (read only)',
  })
  @ApiCommonErrors()
  preview(@CurrentUser() u: RequestUser, @Body() dto: StoryAudienceDto) {
    return this.audience.preview(u.identityId, dto);
  }
}
