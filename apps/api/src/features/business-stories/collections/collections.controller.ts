import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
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
import { CollectionsService } from './collections.service';
import {
  CreateCollectionUploadsDto,
  PublishCollectionDto,
} from './dto/collections.dto';

/**
 * Business Stories F5 «مجموعة قصص»: one story per listing, uploaded and
 * published together. 404 while the `business-stories` flag is off.
 */
@ApiTags('Business Stories: collections')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/collections')
export class CollectionsController {
  constructor(private readonly collections: CollectionsService) {}

  @Get()
  @ApiOperation({
    summary: 'The published collections, newest first, with combined numbers',
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser) {
    return this.collections.list(u.identityId);
  }

  @Post('uploads')
  @ApiOperation({
    summary:
      'Upload slots for every story of a new collection (2–10), in order; replaces any pending upload',
  })
  @ApiCommonErrors()
  uploads(
    @CurrentUser() u: RequestUser,
    @Body() dto: CreateCollectionUploadsDto,
  ) {
    return this.collections.uploads(u.identityId, dto);
  }

  @Post(':id/publish')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Publishes all its uploaded stories together (all or none), each with its listing',
  })
  @ApiCommonErrors()
  publish(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: PublishCollectionDto,
  ) {
    return this.collections.publish(u.identityId, id, dto);
  }
}
