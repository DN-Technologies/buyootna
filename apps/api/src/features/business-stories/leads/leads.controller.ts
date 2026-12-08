import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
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
import { ListLeadsQueryDto, SetLeadStatusDto } from './leads.dto';
import { LeadsService } from './leads.service';

/**
 * Business Stories C4 «العملاء المحتملون»: the active profile's own leads.
 * 404 while the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: leads')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/leads')
export class LeadsController {
  constructor(private readonly leads: LeadsService) {}

  @Get()
  @ApiOperation({
    summary: 'Leads by stage, newest activity first, with counts per stage',
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser, @Query() query: ListLeadsQueryDto) {
    return this.leads.list(u, query);
  }

  @Get(':id')
  @ApiOperation({ summary: 'One lead with its history' })
  @ApiCommonErrors()
  detail(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leads.detail(u, id);
  }

  @Patch(':id/status')
  @ApiOperation({
    summary: 'Set QUALIFIED, CONVERTED or LOST by hand, with an optional note',
  })
  @ApiCommonErrors()
  setStatus(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetLeadStatusDto,
  ) {
    return this.leads.setStatus(u, id, dto);
  }

  @Post(':id/client')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary: '«إضافة للعملاء»: the customer into the client book (repeat-safe)',
  })
  @ApiCommonErrors()
  addToClients(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.leads.addToClients(u, id);
  }
}
