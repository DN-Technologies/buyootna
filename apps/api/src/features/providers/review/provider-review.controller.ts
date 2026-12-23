import {
  Body,
  Get,
  Header,
  Param,
  ParseUUIDPipe,
  ParseEnumPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ApiOperation, ApiParam } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import { RequirePermission } from '../../admin/access/require-permission.decorator';
import { AdminApi } from '../../admin/controllers/admin-api.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { ProvidersGuard } from '../providers.guard';
import {
  ID_IMAGE_SIDES,
  type IdImageSide,
  ProviderRejectDto,
  ProviderRequestChangesDto,
  ProviderReviewQueryDto,
} from './provider-review.dto';
import { ProviderReviewService } from './provider-review.service';

/**
 * «مراجعة مقدمي الخدمة» (admin): the queue, one application, the decision,
 * and the civil ID images (a separate permission, each view audited). 404
 * while the individual-providers flag is off for the admin.
 */
// Class decorators apply bottom-up: AdminApi's guards (signed in, admin,
// permission) run first, then the flag, so no token is 401, not 404
@UseGuards(ProvidersGuard)
@AdminApi()
export class ProviderReviewController {
  constructor(private readonly review: ProviderReviewService) {}

  @Get('providers')
  @RequirePermission('verifications.view')
  @ApiOperation({
    summary:
      'Provider applications by status (PENDING first-come by default), with counts',
  })
  @ApiCommonErrors()
  list(@Query() query: ProviderReviewQueryDto) {
    return this.review.list(query);
  }

  @Get('providers/:identityId')
  @RequirePermission('verifications.view')
  @ApiOperation({
    summary:
      'One application: profile, account, ID checks (whether images exist, never their keys)',
  })
  @ApiParam({ name: 'identityId' })
  @ApiCommonErrors()
  detail(@Param('identityId', ParseUUIDPipe) identityId: string) {
    return this.review.detail(identityId);
  }

  @Post('providers/:identityId/approve')
  @RequirePermission('verifications.decide')
  @ApiOperation({ summary: '«اعتماد»: listed and «موثّق» (audited, notified)' })
  @ApiCommonErrors()
  approve(
    @CurrentUser() admin: RequestUser,
    @Param('identityId', ParseUUIDPipe) identityId: string,
  ) {
    return this.review.approve(identityId, admin.userId);
  }

  @Post('providers/:identityId/request-changes')
  @RequirePermission('verifications.decide')
  @ApiOperation({
    summary:
      '«طلب تعديل»: a reason per field; the provider fixes and sends again (audited, notified)',
  })
  @ApiCommonErrors()
  requestChanges(
    @CurrentUser() admin: RequestUser,
    @Param('identityId', ParseUUIDPipe) identityId: string,
    @Body() dto: ProviderRequestChangesDto,
  ) {
    return this.review.requestChanges(identityId, dto, admin.userId);
  }

  @Post('providers/:identityId/reject')
  @RequirePermission('verifications.decide')
  @ApiOperation({ summary: '«رفض» with a reason (audited, notified)' })
  @ApiCommonErrors()
  reject(
    @CurrentUser() admin: RequestUser,
    @Param('identityId', ParseUUIDPipe) identityId: string,
    @Body() dto: ProviderRejectDto,
  ) {
    return this.review.reject(identityId, dto, admin.userId);
  }

  @Get('providers/:identityId/checks/:checkId/images/:side')
  @RequirePermission('verifications.id_images')
  @Header('Cache-Control', 'no-store')
  @ApiOperation({
    summary:
      'A civil ID image (front, back or selfie) as a 60-second signed link; the view is audited first',
  })
  @ApiCommonErrors()
  image(
    @CurrentUser() admin: RequestUser,
    @Param('identityId', ParseUUIDPipe) identityId: string,
    @Param('checkId', ParseUUIDPipe) checkId: string,
    @Param('side', new ParseEnumPipe(ID_IMAGE_SIDES)) side: IdImageSide,
  ) {
    return this.review.imageUrl(identityId, checkId, side, admin.userId);
  }
}
