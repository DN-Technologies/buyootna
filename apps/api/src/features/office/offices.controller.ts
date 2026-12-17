import {
  Body,
  Controller,
  Delete,
  Get,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { OfficeDashboardResponseDto } from './dto/office-dashboard-response.dto';
import { CreateOfficeServiceDto } from './dto/create-office-service.dto';
import {
  OfficeAdSettingsDto,
  UpdateOfficeAdSettingsDto,
} from './dto/office-ad-settings.dto';
import {
  UpdateAllOfficeServicesDto,
  UpdateOfficeServiceDto,
} from './dto/update-office-service.dto';
import { OfficeAdSettingsService } from './office-ad-settings.service';
import { OfficeServicesService } from './office-services.service';
import { OfficesService } from './offices.service';

@ApiTags('Offices')
@Controller('offices')
export class OfficesController {
  constructor(
    private readonly officesService: OfficesService,
    private readonly officeServices: OfficeServicesService,
    private readonly adSettings: OfficeAdSettingsService,
  ) {}

  @Get('me/dashboard')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({
    summary:
      "Get the current office identity's home dashboard: stats, ad-package state, its active ads and its services",
  })
  @ApiResponse({ status: 200, type: OfficeDashboardResponseDto })
  @ApiResponse({
    status: 403,
    description: 'The active persona is not an office',
  })
  @ApiCommonErrors()
  async getDashboard(@CurrentUser() reqUser: RequestUser) {
    return this.officesService.getDashboard(
      reqUser.identityId,
      reqUser.identityType,
    );
  }

  @Post('me/services')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({
    summary: '«إضافة خدمة»: add a service to the current office',
  })
  @ApiBody({ type: CreateOfficeServiceDto })
  @ApiResponse({ status: 201, description: 'The created service' })
  @ApiResponse({ status: 400, description: 'Invalid, or already added' })
  @ApiResponse({ status: 403, description: 'Not an approved office' })
  @ApiCommonErrors()
  async createService(
    @CurrentUser() reqUser: RequestUser,
    @Body() dto: CreateOfficeServiceDto,
  ) {
    return this.officeServices.create(
      reqUser.identityId,
      reqUser.identityType,
      dto,
    );
  }

  @Get('me/services')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({ summary: "The current office's services, newest first" })
  @ApiCommonErrors()
  async listMyServices(@CurrentUser() reqUser: RequestUser) {
    return this.officeServices.listMine(
      reqUser.identityId,
      reqUser.identityType,
    );
  }

  @Patch('me/services')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({ summary: "Hide or show all the current office's services" })
  @ApiBody({ type: UpdateAllOfficeServicesDto })
  @ApiCommonErrors()
  async updateAllServices(
    @CurrentUser() reqUser: RequestUser,
    @Body() dto: UpdateAllOfficeServicesDto,
  ) {
    return this.officeServices.setAllHidden(
      reqUser.identityId,
      reqUser.identityType,
      dto.isHidden,
    );
  }

  @Patch('me/services/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({
    summary:
      "Change one of the current office's services: its name, description or visibility",
  })
  @ApiBody({ type: UpdateOfficeServiceDto })
  @ApiResponse({ status: 404, description: "Not one of the office's" })
  @ApiCommonErrors()
  async updateService(
    @CurrentUser() reqUser: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: UpdateOfficeServiceDto,
  ) {
    return this.officeServices.update(
      reqUser.identityId,
      reqUser.identityType,
      id,
      dto,
    );
  }

  @Delete('me/services')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({ summary: "Delete all the current office's services" })
  @ApiCommonErrors()
  async deleteAllServices(@CurrentUser() reqUser: RequestUser) {
    return this.officeServices.removeAll(
      reqUser.identityId,
      reqUser.identityType,
    );
  }

  @Delete('me/services/:id')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({ summary: "Delete one of the current office's services" })
  @ApiResponse({ status: 404, description: "Not one of the office's" })
  @ApiCommonErrors()
  async deleteService(
    @CurrentUser() reqUser: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.officeServices.remove(
      reqUser.identityId,
      reqUser.identityType,
      id,
    );
  }

  @Get('me/ad-settings')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({ summary: "«ادارة الاعلانات»: the current office's switches" })
  @ApiResponse({ status: 200, type: OfficeAdSettingsDto })
  @ApiResponse({
    status: 403,
    description: 'The active persona is not an office',
  })
  @ApiCommonErrors()
  async getAdSettings(@CurrentUser() reqUser: RequestUser) {
    return this.adSettings.get(reqUser.identityId, reqUser.identityType);
  }

  @Patch('me/ad-settings')
  @UseGuards(AuthGuard('jwt'))
  @ApiAuth()
  @ApiOperation({
    summary: '«ادارة الاعلانات»: change any of the switches',
  })
  @ApiBody({ type: UpdateOfficeAdSettingsDto })
  @ApiResponse({ status: 200, type: OfficeAdSettingsDto })
  @ApiResponse({
    status: 403,
    description: 'The active persona is not an office',
  })
  @ApiCommonErrors()
  async updateAdSettings(
    @CurrentUser() reqUser: RequestUser,
    @Body() dto: UpdateOfficeAdSettingsDto,
  ) {
    return this.adSettings.update(
      reqUser.identityId,
      reqUser.identityType,
      dto,
    );
  }
}
