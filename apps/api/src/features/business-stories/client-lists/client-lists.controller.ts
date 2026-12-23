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
import { ClientListsService } from './client-lists.service';
import {
  ClientListMembersDto,
  ClientListsQueryDto,
  CreateClientListDto,
  UpdateClientListDto,
} from './dto/client-lists.dto';
import { TracksFeature } from '../../analytics/events/tracks-feature';

/**
 * Business Stories A3 «القوائم»: the current company's or office's client
 * lists. A list's members are listed by GET /users/profile/clients?listId=.
 * 404 while the `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: client lists')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/client-lists')
export class ClientListsController {
  constructor(private readonly lists: ClientListsService) {}

  @Get()
  @ApiOperation({
    summary:
      'The lists with member counts, and suggested lists not made yet; with clientId, which lists that client is in',
  })
  @ApiCommonErrors()
  all(@CurrentUser() u: RequestUser, @Query() query: ClientListsQueryDto) {
    return this.lists.lists(u.identityId, query.clientId);
  }

  @Post()
  @TracksFeature('client_list')
  @ApiOperation({ summary: 'Make a list (a suggested one or its own)' })
  @ApiCommonErrors()
  create(@CurrentUser() u: RequestUser, @Body() dto: CreateClientListDto) {
    return this.lists.create(u.identityId, dto);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Rename or recolour a list' })
  @ApiCommonErrors()
  update(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientListDto,
  ) {
    return this.lists.update(u.identityId, id, dto);
  }

  @Delete(':id')
  @HttpCode(204)
  @ApiOperation({ summary: 'Delete a list (its clients stay in the book)' })
  @ApiCommonErrors()
  async remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ): Promise<void> {
    await this.lists.remove(u.identityId, id);
  }

  @Post(':id/members')
  @TracksFeature('client_list')
  @ApiOperation({ summary: 'Add clients of the book to the list (bulk)' })
  @ApiCommonErrors()
  addMembers(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClientListMembersDto,
  ) {
    return this.lists.addMembers(u.identityId, id, dto.clientIds);
  }

  @Post(':id/members/remove')
  @HttpCode(200)
  @ApiOperation({ summary: 'Take clients out of the list (bulk)' })
  @ApiCommonErrors()
  removeMembers(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClientListMembersDto,
  ) {
    return this.lists.removeMembers(u.identityId, id, dto.clientIds);
  }
}
