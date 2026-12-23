import { BadRequestException, Injectable } from '@nestjs/common';
import { AdminUsersService } from '../users/admin-users.service';
import { AdminUsersFilterDto } from '../../dto/admin-users-filter.dto';
import { csvCell, EXPORT_MAX_ROWS } from './csv-cell';

/** The fields of the admin's users list that go into the CSV. */
export interface ExportUserRow {
  id: string;
  name?: string | null;
  email?: string | null;
  phone?: string | null;
  accountType?: string | null;
  subscriptionPlan?: string | null;
  adsCount?: number | null;
  accountStatus?: string | null;
  registrationDate?: string | null;
}

/** The users CSV's columns, shared with the background export (P2-7). */
export const USERS_CSV_HEADERS = [
  'معرف الفرد',
  'الاسم',
  'البريد الإلكتروني',
  'رقم الهاتف',
  'نوع الحساب',
  'الاشتراك',
  'عدد الإعلانات',
  'الحالة',
  'تاريخ التسجيل',
];

/** One account as a CSV line's cells (each formula-safe and quoted). */
export function usersCsvRow(user: ExportUserRow): string[] {
  return [
    csvCell(user.id),
    csvCell(user.name),
    csvCell(user.email),
    csvCell(user.phone),
    csvCell(user.accountType),
    csvCell(user.subscriptionPlan),
    csvCell(user.adsCount ?? 0),
    csvCell(user.accountStatus),
    csvCell(user.registrationDate),
  ];
}

interface ExportUsersPage {
  data: ExportUserRow[];
  meta?: { total?: number };
}

type GetUsers = (filters: AdminUsersFilterDto) => Promise<ExportUsersPage>;

@Injectable()
export class AdminExportService {
  constructor(private readonly adminUsersService: AdminUsersService) {}

  async exportUsersCsv(
    filters: AdminUsersFilterDto,
    getUsersFn?: GetUsers,
  ): Promise<string> {
    return (await this.buildUsersCsv(filters, getUsersFn)).csv;
  }

  /**
   * The CSV and how many accounts are in it (the audit entry records both
   * the filters and the count). More than 5,000 matching accounts is
   * refused (400 EXPORT_TOO_LARGE), never cut short: narrow the filters.
   */
  async buildUsersCsv(
    filters: AdminUsersFilterDto,
    getUsersFn?: GetUsers,
  ): Promise<{ csv: string; rowCount: number }> {
    const res: ExportUsersPage = getUsersFn
      ? await getUsersFn({ ...filters, page: 1, limit: EXPORT_MAX_ROWS })
      : await this.adminUsersService.getUsers({
          ...filters,
          page: 1,
          limit: EXPORT_MAX_ROWS,
        });

    const total = Number(res.meta?.total ?? res.data.length);
    if (total > EXPORT_MAX_ROWS) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'EXPORT_TOO_LARGE',
        message: `النتائج ${total.toLocaleString('en-US')} حساباً، والحد للتصدير ${EXPORT_MAX_ROWS.toLocaleString('en-US')}. ضيّق التصفية ثم صدّر.`,
        total,
        max: EXPORT_MAX_ROWS,
      });
    }

    const headers = USERS_CSV_HEADERS;
    const escapeCsv = csvCell;
    const rows = res.data.map(usersCsvRow);

    // UTF-8 BOM (\uFEFF) ensures Arabic text renders properly in Excel
    const csvContent =
      '\uFEFF' +
      [headers.map(escapeCsv).join(','), ...rows.map((r) => r.join(','))].join(
        '\r\n',
      );

    return { csv: csvContent, rowCount: rows.length };
  }
}
