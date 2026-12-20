import { Injectable } from '@nestjs/common';
import { AdminUsersFilterDto } from '../../dto/admin-users-filter.dto';
import { AdminUpdateStatusDto } from '../../dto/admin-update-status.dto';
import { AdminCreateIndividualDto } from '../../dto/admin-create-individual.dto';
import {
  AdminNotifyUsersDto,
  AdminNotifyUsersResponseDto,
} from '../../dto/admin-notify-users.dto';
import { AdminUsersListService } from './admin-users-list.service';
import { AdminUserDetailService } from './admin-user-detail.service';
import { AdminUserAccountService } from './admin-user-account.service';
import { AdminUsersNotifyService } from './admin-users-notify.service';
import { formatArabicDate } from './admin-users-list.rules';

/**
 * The admin's users, one entry point for AdminService and the testing
 * portal. The work lives in focused services:
 * - AdminUsersListService: the users table (filters, paging, counts)
 * - AdminUserDetailService: a user's page
 * - AdminUserAccountService: delete, status, add an individual
 * - AdminUsersNotifyService: «ارسال اشعار»
 */
@Injectable()
export class AdminUsersService {
  constructor(
    private readonly list: AdminUsersListService,
    private readonly detail: AdminUserDetailService,
    private readonly account: AdminUserAccountService,
    private readonly notify: AdminUsersNotifyService,
  ) {}

  getUsers(filters: AdminUsersFilterDto) {
    return this.list.getUsers(filters);
  }

  getUserById(id: string) {
    return this.detail.getUserById(id);
  }

  deleteUser(id: string, adminUserId?: string) {
    return this.account.deleteUser(id, adminUserId);
  }

  updateUserStatus(id: string, dto: AdminUpdateStatusDto, adminUserId?: string) {
    return this.account.updateUserStatus(id, dto, adminUserId);
  }

  createIndividual(dto: AdminCreateIndividualDto) {
    return this.account.createIndividual(dto);
  }

  notifyUsers(
    dto: AdminNotifyUsersDto,
    adminUserId?: string,
  ): Promise<AdminNotifyUsersResponseDto> {
    return this.notify.notifyUsers(dto, adminUserId);
  }

  formatArabicDate(date: Date): string {
    return formatArabicDate(date);
  }
}
