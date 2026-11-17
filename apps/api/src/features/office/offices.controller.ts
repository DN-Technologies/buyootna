import { Body, Controller, Get, Post, UseGuards } from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiBody, ApiOperation, ApiResponse, ApiTags } from '@nestjs/swagger';
import { CurrentUser } from '../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { OfficeDashboardResponseDto } from './dto/office-dashboard-response.dto';
import { CreateOfficeServiceDto } from './dto/create-office-service.dto';
import { OfficeServicesService } from './office-services.service';
import { OfficesService } from './offices.service';

@ApiTags('Offices')
@Controller('offices')
export class OfficesController {
  constructor(
    private readonly officesService: OfficesService,
    private readonly officeServices: OfficeServicesService,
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
}
