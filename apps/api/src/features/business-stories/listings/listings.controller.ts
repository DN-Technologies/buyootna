import {
  Body,
  Controller,
  Delete,
  Get,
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
import { CloseListingDto } from './listings.dto';
import { ListingsService } from './listings.service';
import { PriceDropsService } from './price-drops.service';

/**
 * Business Stories B6 «تم البيع / تم التأجير» and B5 «تخفيض السعر». 404 while the
 * `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: listings')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/listings')
export class ListingsController {
  constructor(
    private readonly listings: ListingsService,
    private readonly priceDrops: PriceDropsService,
  ) {}

  @Get(':id/price-drop')
  @ApiOperation({
    summary:
      'Your ad’s recent price drop, if any, and your clients who asked about it or one like it',
  })
  @ApiCommonErrors()
  priceDrop(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.priceDrops.suggestion(u, id);
  }

  @Post(':id/close')
  @ApiOperation({
    summary:
      'Close one of your live ads with a deal or for another reason; declines its waiting viewings and counts its live stories',
  })
  @ApiCommonErrors()
  close(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: CloseListingDto,
  ) {
    return this.listings.close(u, id, dto.outcome);
  }

  @Delete(':id/stories')
  @ApiOperation({ summary: 'Delete your live stories of one of your ads' })
  @ApiCommonErrors()
  deleteStories(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.listings.deleteStories(u, id);
  }
}
