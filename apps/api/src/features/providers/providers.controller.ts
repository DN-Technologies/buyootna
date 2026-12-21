import {
  Body,
  Controller,
  Delete,
  Get,
  Patch,
  Post,
  Query,
  UploadedFile,
  UploadedFiles,
  UseGuards,
  UseInterceptors,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import {
  FileFieldsInterceptor,
  FileInterceptor,
  FilesInterceptor,
} from '@nestjs/platform-express';
import { ApiConsumes, ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import {
  CreateProviderDto,
  PORTFOLIO_MAX,
  ProviderIdentityCheckDto,
  UpdateProviderDto,
} from './providers.dto';
import { ProvidersGuard } from './providers.guard';
import {
  type IdentityCheckFiles,
  PROVIDER_IMAGE_MAX_BYTES,
  ProvidersService,
} from './providers.service';

const LIMITS = { limits: { fileSize: PROVIDER_IMAGE_MAX_BYTES } };

/**
 * «مزود خدمة فردي»: the provider's own profile, its photos, its civil ID
 * check and sending it for review. 404 while the `individual-providers`
 * flag is off for the caller.
 */
@ApiTags('Providers')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), ProvidersGuard)
@Controller('providers')
export class ProvidersController {
  constructor(private readonly providers: ProvidersService) {}

  @Get('trades')
  @ApiOperation({ summary: 'Trades and their services (ids and labels)' })
  trades() {
    return this.providers.trades();
  }

  @Post('me')
  @ApiOperation({
    summary: 'Add a provider profile to this account (a DRAFT, not listed)',
  })
  @ApiCommonErrors()
  create(@CurrentUser() u: RequestUser, @Body() dto: CreateProviderDto) {
    return this.providers.create(u, dto);
  }

  @Get('me')
  @ApiOperation({ summary: 'The active provider profile and its review state' })
  @ApiCommonErrors()
  mine(@CurrentUser() u: RequestUser) {
    return this.providers.mine(u.identityId);
  }

  @Patch('me')
  @ApiOperation({ summary: 'Edit the provider profile' })
  @ApiCommonErrors()
  update(@CurrentUser() u: RequestUser, @Body() dto: UpdateProviderDto) {
    return this.providers.update(u, dto);
  }

  @Post('me/avatar')
  @UseInterceptors(FileInterceptor('avatar', LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '«إضافة صورة شخصية»' })
  @ApiCommonErrors()
  avatar(
    @CurrentUser() u: RequestUser,
    @UploadedFile() file?: Express.Multer.File,
  ) {
    return this.providers.setAvatar(u, file);
  }

  @Post('me/portfolio')
  @UseInterceptors(FilesInterceptor('photos', PORTFOLIO_MAX, LIMITS))
  @ApiConsumes('multipart/form-data')
  @ApiOperation({ summary: '«معرض الأعمال»: add photos (10 in all)' })
  @ApiCommonErrors()
  addPortfolio(
    @CurrentUser() u: RequestUser,
    @UploadedFiles() files: Express.Multer.File[],
  ) {
    return this.providers.addPortfolio(u, files);
  }

  @Delete('me/portfolio')
  @ApiOperation({ summary: 'Remove one portfolio photo by its URL' })
  @ApiCommonErrors()
  removePortfolio(@CurrentUser() u: RequestUser, @Query('url') url: string) {
    return this.providers.removePortfolio(u, url);
  }

  @Post('me/identity-check')
  @UseInterceptors(
    FileFieldsInterceptor(
      [
        { name: 'front', maxCount: 1 },
        { name: 'back', maxCount: 1 },
        { name: 'selfie', maxCount: 1 },
      ],
      LIMITS,
    ),
  )
  @ApiConsumes('multipart/form-data')
  @ApiOperation({
    summary:
      '«تحقق الهوية»: civil ID front and back and a selfie, kept private',
  })
  @ApiCommonErrors()
  identityCheck(
    @CurrentUser() u: RequestUser,
    @Body() dto: ProviderIdentityCheckDto,
    @UploadedFiles() files: IdentityCheckFiles,
  ) {
    return this.providers.saveIdentityCheck(u, dto, files);
  }

  @Post('me/submit')
  @ApiOperation({ summary: '«إرسال الطلب»: send the application for review' })
  @ApiCommonErrors()
  submit(@CurrentUser() u: RequestUser) {
    return this.providers.submit(u);
  }
}
