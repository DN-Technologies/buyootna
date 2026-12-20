import {
  Body,
  Controller,
  Get,
  Param,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiParam, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { OptionalJwtGuard } from '../../core/guards/optional-jwt.guard';
import { AdminApi } from '../admin/controllers/admin-api.decorator';
import { RequirePermission } from '../admin/access/require-permission.decorator';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import {
  CreateFeatureFlagDto,
  UpdateFeatureFlagDto,
} from './dto/feature-flag.dto';
import { FeatureFlagsService } from './feature-flags.service';

/** The app's flags: every flag resolved for the caller (signed in or not). */
@ApiTags('Config')
@Controller('config')
export class FeatureFlagsController {
  constructor(private readonly flags: FeatureFlagsService) {}

  @Get('flags')
  @UseGuards(OptionalJwtGuard)
  @ApiOperation({
    summary:
      'Feature flags resolved for the caller: { [key]: boolean }; unknown keys are off',
  })
  getFlags(@CurrentUser() user?: RequestUser) {
    return this.flags.resolvedFor(user?.userId ?? null);
  }
}

@AdminApi()
export class AdminFeatureFlagsController {
  constructor(private readonly flags: FeatureFlagsService) {}

  @Get('feature-flags')
  @RequirePermission('flags.view')
  @ApiOperation({ summary: 'Every feature flag in this environment' })
  list() {
    return this.flags.list();
  }

  @Post('feature-flags')
  @RequirePermission('flags.edit')
  @ApiOperation({
    summary: 'Create a feature flag (OFF by default); audit-logged',
  })
  create(@CurrentUser() admin: RequestUser, @Body() dto: CreateFeatureFlagDto) {
    return this.flags.create(dto, admin.userId);
  }

  @Patch('feature-flags/:key')
  @RequirePermission('flags.edit')
  @ApiParam({ name: 'key' })
  @ApiOperation({
    summary:
      "Change a flag's state, percent, testers or description; audit-logged",
  })
  update(
    @CurrentUser() admin: RequestUser,
    @Param('key') key: string,
    @Body() dto: UpdateFeatureFlagDto,
  ) {
    return this.flags.update(key, dto, admin.userId);
  }
}
