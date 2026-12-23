import {
  Body,
  Controller,
  HttpCode,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  IsArray,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import type { Request } from 'express';
import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { OptionalJwtGuard } from '../../../core/guards/optional-jwt.guard';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import {
  AnalyticsEventsService,
  MAX_EVENTS_PER_BATCH,
} from './analytics-events.service';

export class AnalyticsBatchDto {
  // The random id the app made on first launch
  @IsUUID()
  anonId!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  platform?: string;

  @IsOptional()
  @IsString()
  @MaxLength(24)
  appVersion?: string;

  @IsOptional()
  @IsString()
  @MaxLength(24)
  runtime?: string;

  // Each one is checked against the catalogue on its own; a bad one is
  // reported back and the rest are kept
  @IsArray()
  @ArrayMaxSize(MAX_EVENTS_PER_BATCH)
  events!: unknown[];
}

@ApiTags('Analytics')
@Controller('analytics')
export class AnalyticsEventsController {
  constructor(private readonly events: AnalyticsEventsService) {}

  @Post('events')
  @HttpCode(200)
  @UseGuards(OptionalJwtGuard)
  @ApiOperation({
    summary:
      'Product events from the app, signed in or not: up to 50 per batch, each checked against the catalogue (no free text). Retries are harmless (eventId). Nothing is stored while the analytics-events flag is off for the caller (enabled: false). 429 past 30 batches a minute',
  })
  ingest(
    @Body() dto: AnalyticsBatchDto,
    @Req() req: Request,
    @CurrentUser() user?: RequestUser,
  ) {
    return this.events.ingest(
      {
        userId: user?.userId,
        identityId: user?.identityId,
        identityType: user?.identityType,
        ip: req.ip,
      },
      dto,
    );
  }
}
