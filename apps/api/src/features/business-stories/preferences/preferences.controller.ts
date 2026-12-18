import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  Param,
  ParseUUIDPipe,
  Post,
  Put,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { ClientPreferenceDto } from './preferences.dto';
import { PreferencesService } from './preferences.service';

/**
 * Business Stories D1 «التفضيلات» on a client of the current company's or
 * office's book. 404 while the `business-stories` flag is off for the
 * caller, and for another business's client.
 */
@ApiTags('Business Stories: preferences')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/clients/:clientId/preferences')
export class ClientPreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({
    summary:
      "What the business noted, and the client's saved searches while they share them",
  })
  @ApiCommonErrors()
  get(
    @CurrentUser() u: RequestUser,
    @Param('clientId', ParseUUIDPipe) clientId: string,
  ) {
    return this.preferences.forClient(u.identityId, clientId);
  }

  @Put()
  @ApiOperation({ summary: 'Save what the client wants (replaces it)' })
  @ApiCommonErrors()
  record(
    @CurrentUser() u: RequestUser,
    @Param('clientId', ParseUUIDPipe) clientId: string,
    @Body() dto: ClientPreferenceDto,
  ) {
    return this.preferences.record(u.identityId, clientId, dto);
  }

  @Delete()
  @HttpCode(204)
  @ApiOperation({ summary: 'Clear what the business noted' })
  @ApiCommonErrors()
  async clear(
    @CurrentUser() u: RequestUser,
    @Param('clientId', ParseUUIDPipe) clientId: string,
  ): Promise<void> {
    await this.preferences.clear(u.identityId, clientId);
  }
}

/**
 * Business Stories D1 «شارك تفضيلاتي»: a customer's shares of their saved
 * searches with companies and offices. 404 while the flag is off for the
 * caller, and for a persona that isn't a customer.
 */
@ApiTags('Business Stories: preferences')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/preference-shares')
export class PreferenceSharesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'The businesses the customer shares with now' })
  @ApiCommonErrors()
  all(@CurrentUser() u: RequestUser) {
    return this.preferences.shares(u.identityId);
  }

  @Get(':businessId')
  @ApiOperation({
    summary: 'What sharing with this business shows it, and whether it is on',
  })
  @ApiCommonErrors()
  state(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return this.preferences.shareState(u.identityId, businessId);
  }

  @Put(':businessId')
  @ApiOperation({ summary: 'Share the saved searches with this business' })
  @ApiCommonErrors()
  share(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ) {
    return this.preferences.share(u.identityId, businessId);
  }

  @Delete(':businessId')
  @HttpCode(204)
  @ApiOperation({ summary: 'Stop sharing with this business' })
  @ApiCommonErrors()
  async revoke(
    @CurrentUser() u: RequestUser,
    @Param('businessId', ParseUUIDPipe) businessId: string,
  ): Promise<void> {
    await this.preferences.revoke(u.identityId, businessId);
  }
}

/**
 * Business Stories D1: what customers shared with the current company or
 * office, seen before (or without) adding them to its book. 404 while the
 * flag is off, and for a share that stopped.
 */
@ApiTags('Business Stories: preferences')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/shared-preferences')
export class SharedPreferencesController {
  constructor(private readonly preferences: PreferencesService) {}

  @Get()
  @ApiOperation({ summary: 'Customers sharing their searches with it now' })
  @ApiCommonErrors()
  all(@CurrentUser() u: RequestUser) {
    return this.preferences.received(u.identityId);
  }

  @Get(':customerId')
  @ApiOperation({ summary: "One customer's shared searches" })
  @ApiCommonErrors()
  one(
    @CurrentUser() u: RequestUser,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ) {
    return this.preferences.receivedFrom(u.identityId, customerId);
  }

  @Post(':customerId/dismiss')
  @HttpCode(204)
  @ApiOperation({ summary: '«تجاهل»: off the list until they share again' })
  @ApiCommonErrors()
  async dismiss(
    @CurrentUser() u: RequestUser,
    @Param('customerId', ParseUUIDPipe) customerId: string,
  ): Promise<void> {
    await this.preferences.dismiss(u.identityId, customerId);
  }
}
