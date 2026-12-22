import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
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
import { CampaignStatsService } from './campaign-stats';
import { CampaignsService } from './campaigns.service';
import {
  CampaignActionDto,
  CreateCampaignDto,
  UpdateCampaignDto,
} from './dto/campaigns.dto';

/**
 * Business Stories E1 «الحملات»: the current company's or office's
 * campaigns. A story joins one with `campaignId` on publish or schedule.
 * 404 while the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: campaigns')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/campaigns')
export class CampaignsController {
  constructor(
    private readonly campaigns: CampaignsService,
    private readonly campaignStats: CampaignStatsService,
  ) {}

  @Get()
  @ApiOperation({
    summary:
      'The campaigns, newest first, with their listings (closed ones flagged) and story counts',
  })
  @ApiCommonErrors()
  all(@CurrentUser() u: RequestUser) {
    return this.campaigns.list(u.identityId);
  }

  @Get(':id/stats')
  @ApiOperation({
    summary:
      "E2: a campaign's numbers (reach, views, engagement, inquiries, leads) and each story's",
  })
  @ApiCommonErrors()
  stats(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaignStats.stats(u.identityId, id);
  }

  @Get(':id')
  @ApiOperation({
    summary: 'A campaign with its stories (waiting, live and ended)',
  })
  @ApiCommonErrors()
  one(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.campaigns.get(u.identityId, id);
  }

  @Post()
  @ApiOperation({ summary: 'Make a campaign (saved as a draft)' })
  @ApiCommonErrors()
  create(@CurrentUser() u: RequestUser, @Body() dto: CreateCampaignDto) {
    return this.campaigns.create(u.identityId, dto);
  }

  @Patch(':id')
  @ApiOperation({
    summary: 'Change its name, description, listings, audience or dates',
  })
  @ApiCommonErrors()
  update(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateCampaignDto,
  ) {
    return this.campaigns.update(u.identityId, id, dto);
  }

  @Post(':id/status')
  @HttpCode(200)
  @ApiOperation({
    summary:
      'E3: start (or schedule), pause, resume, complete or archive; pausing hides its stories from customers',
  })
  @ApiCommonErrors()
  act(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CampaignActionDto,
  ) {
    return this.campaigns.act(u.identityId, id, dto.action);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete a campaign (its stories keep running, unlinked)',
  })
  @ApiCommonErrors()
  async remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.campaigns.remove(u.identityId, id);
  }
}
