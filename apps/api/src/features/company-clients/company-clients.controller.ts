import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { ClientBookGuard } from '../business-stories/business-stories.guard';
import { CompanyClientsService } from './company-clients.service';
import {
  AddClientDto,
  CandidatesDto,
  ClientNoteDto,
  ListClientsDto,
  UpdateClientDto,
} from './dto/clients.dto';
import { TracksFeature } from '../analytics/events/tracks-feature';

/**
 * «قائمة العملاء» of the signed-in company persona, next to its invoices
 * (/users/profile/invoices). Private to that company.
 */
@ApiTags('Company clients')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), ClientBookGuard)
@Controller('users/profile/clients')
export class CompanyClientsController {
  constructor(private readonly clients: CompanyClientsService) {}

  @Get()
  @ApiOperation({
    summary: 'The client list with its four cards; search, filter, sort',
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser, @Query() query: ListClientsDto) {
    return this.clients.list(u.identityId, query);
  }

  @Get('candidates')
  @ApiOperation({
    summary:
      'The «اصدار فاتورة» picker: the list plus personas the company dealt with that are not in it yet',
  })
  @ApiCommonErrors()
  candidates(@CurrentUser() u: RequestUser, @Query() query: CandidatesDto) {
    return this.clients.candidates(u.identityId, query);
  }

  @Post()
  @TracksFeature('client_book')
  @ApiOperation({
    summary:
      'Add a persona the company dealt with, or a client outside the app',
  })
  @ApiCommonErrors()
  add(@CurrentUser() u: RequestUser, @Body() dto: AddClientDto) {
    return this.clients.add(u.identityId, dto);
  }

  @Get(':id')
  @ApiOperation({
    summary: "A client's page: details, requests, invoices, notes",
  })
  @ApiCommonErrors()
  get(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.clients.get(u.identityId, id);
  }

  @Patch(':id')
  @ApiOperation({ summary: 'Internal name + colour, status, pin' })
  @ApiCommonErrors()
  update(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateClientDto,
  ) {
    return this.clients.update(u.identityId, id, dto);
  }

  @Delete(':id')
  @ApiOperation({
    summary: 'Remove from the list (its notes go; invoices and requests stay)',
  })
  @ApiCommonErrors()
  remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.clients.remove(u.identityId, id);
  }

  @Post(':id/notes')
  @ApiOperation({
    summary:
      'A private note on the client (optionally about one of its requests)',
  })
  @ApiCommonErrors()
  addNote(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: ClientNoteDto,
  ) {
    return this.clients.addNote(u.identityId, id, dto);
  }

  @Patch(':id/notes/:noteId')
  @ApiCommonErrors()
  updateNote(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
    @Body() dto: ClientNoteDto,
  ) {
    return this.clients.updateNote(u.identityId, id, noteId, dto);
  }

  @Delete(':id/notes/:noteId')
  @ApiCommonErrors()
  removeNote(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('noteId', ParseUUIDPipe) noteId: string,
  ) {
    return this.clients.removeNote(u.identityId, id, noteId);
  }

  @Get(':id/requests/:requestId')
  @ApiOperation({
    summary: "A client's request: its invoices and the company's notes on it",
  })
  @ApiCommonErrors()
  requestExtras(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Param('requestId', ParseUUIDPipe) requestId: string,
  ) {
    return this.clients.requestExtras(u.identityId, id, requestId);
  }
}
