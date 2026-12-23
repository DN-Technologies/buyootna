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
import {
  CreateSegmentDto,
  SegmentRulesDto,
  UpdateSegmentDto,
} from './segments.dto';
import { SegmentsService } from './segments.service';
import { TracksFeature } from '../../analytics/events/tracks-feature';

/**
 * Business Stories A2 «شرائح ذكية»: the current company's or office's
 * segments. A story is sent to one with `audience.segmentIds`. 404 while
 * the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: segments')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/segments')
export class SegmentsController {
  constructor(private readonly segments: SegmentsService) {}

  @Get()
  @ApiOperation({ summary: 'The segments with who each reaches now' })
  @ApiCommonErrors()
  all(@CurrentUser() u: RequestUser) {
    return this.segments.list(u.identityId);
  }

  @Post('count')
  @HttpCode(200)
  @ApiOperation({ summary: 'Who these rules reach now (while editing)' })
  @ApiCommonErrors()
  count(@CurrentUser() u: RequestUser, @Body() dto: SegmentRulesDto) {
    return this.segments.count(u.identityId, dto.rules);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One segment' })
  @ApiCommonErrors()
  one(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.segments.one(u.identityId, id);
  }

  @Post()
  @TracksFeature('segment')
  @ApiOperation({ summary: 'Save a segment' })
  @ApiCommonErrors()
  create(@CurrentUser() u: RequestUser, @Body() dto: CreateSegmentDto) {
    return this.segments.create(u.identityId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename it or change its rules' })
  @ApiCommonErrors()
  update(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateSegmentDto,
  ) {
    return this.segments.update(u.identityId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({
    summary: 'Delete it (stories already sent keep their audience)',
  })
  @ApiCommonErrors()
  async remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.segments.remove(u.identityId, id);
  }
}
