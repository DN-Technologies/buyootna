import { Get, Query } from '@nestjs/common';
import { ApiOperation, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsInt, IsOptional, IsUUID, Max, Min } from 'class-validator';
import { ApiCommonErrors } from '../../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../access/require-permission.decorator';
import { AdminApi } from '../../controllers/admin-api.decorator';
import { AdminActivityQueryDto } from '../admin-activity.dto';
import {
  AdminConversationsService,
  CONVERSATION_PAGE_MAX,
} from './admin-conversations.service';

export class AdminConversationListQueryDto {
  @ApiPropertyOptional({ default: 1 })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  page?: number;

  @ApiPropertyOptional({ default: 20, maximum: CONVERSATION_PAGE_MAX })
  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(CONVERSATION_PAGE_MAX)
  limit?: number;

  @ApiPropertyOptional({ description: 'Only conversations this persona is in' })
  @IsOptional()
  @IsUUID('all', { message: 'identityId: معرّف غير صحيح' })
  identityId?: string;
}

/**
 * «المحادثات» (P2-4): metadata only, never what was said. The numbers use
 * growth.analytics.view; the list of conversations (who talked to whom)
 * uses users.view until conversations.metadata.view comes with the roles
 * work.
 */
@AdminApi()
export class AdminConversationsController {
  constructor(private readonly conversations: AdminConversationsService) {}

  @Get('analytics/conversations')
  @RequirePermission('growth.analytics.view')
  @ApiOperation({
    summary:
      'Conversations started per Kuwait day by where they began (listing, request, story, direct), messages per day, offers and appointments made and accepted, against the same number of days before; and each business on the receiving side: conversations received, share answered within 24 h, median first reply, unanswered. No message text (max 92 days)',
  })
  @ApiCommonErrors()
  getOverview(@Query() query: AdminActivityQueryDto) {
    return this.conversations.overview(query);
  }

  @Get('conversations')
  @RequirePermission('users.view')
  @ApiOperation({
    summary:
      'Conversations, newest activity first: participants (names only), where they began, dates, and how many messages, files and proposals. Never the messages themselves',
  })
  @ApiCommonErrors()
  getList(@Query() query: AdminConversationListQueryDto) {
    return this.conversations.list(query);
  }
}
