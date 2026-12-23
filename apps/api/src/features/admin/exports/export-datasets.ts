import { Type } from 'class-transformer';
import {
  IsDate,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
} from 'class-validator';
import type { AdminPermission } from '../access/admin-permissions';
import { AdminUsersFilterDto } from '../dto/admin-users-filter.dto';
import { csvCell } from '../services/dashboard/csv-cell';

/** A background export never carries more rows than this; more is refused. */
export const EXPORT_JOB_MAX_ROWS = 50_000;
// Rows read per page while building the file
export const EXPORT_PAGE_SIZE = 1000;
// The file stays this long after it is ready, then it is deleted
export const EXPORT_FILE_HOURS = 24;
// One signed link works this long (never past the file's expiry)
export const EXPORT_LINK_SECONDS = 15 * 60;
// Export history rows are deleted after this many days
export const EXPORT_HISTORY_DAYS = 365;
// Exports one admin can have waiting or running at once
export const EXPORT_MAX_ACTIVE = 3;
export const EXPORTS_FLAG = 'admin-v2-exports';

export const EXPORT_DATASETS = ['users', 'audit'] as const;
export type ExportDataset = (typeof EXPORT_DATASETS)[number];

/** The audit log export's filters (the same as the audit page's). */
export class AuditExportFilterDto {
  @IsOptional()
  @IsUUID()
  actorUserId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  action?: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  targetType?: string;

  @IsOptional()
  @IsUUID()
  targetUserId?: string;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  from?: Date;

  @IsOptional()
  @Type(() => Date)
  @IsDate()
  to?: Date;
}

export interface DatasetDef {
  key: ExportDataset;
  title: string;
  // Needed to ask for it and, still, to download it
  permission: AdminPermission;
  filtersDto: new () => object;
  fileName: string;
}

export const DATASETS: Record<ExportDataset, DatasetDef> = {
  users: {
    key: 'users',
    title: 'الحسابات',
    permission: 'users.export',
    // The users list's filters; its paging is dropped
    filtersDto: AdminUsersFilterDto,
    fileName: 'buyootna-users',
  },
  audit: {
    key: 'audit',
    title: 'سجل العمليات',
    permission: 'audit.view',
    filtersDto: AuditExportFilterDto,
    fileName: 'buyootna-audit-log',
  },
};

export const AUDIT_CSV_HEADERS = [
  'الرقم',
  'الوقت (UTC)',
  'المنفذ',
  'أدوار المنفذ',
  'الإجراء',
  'نوع الهدف',
  'الهدف',
  'الحساب المستهدف',
  'السبب',
  'IP',
];

export interface AuditExportRow {
  seq: string;
  at: string;
  actorType: string;
  actor: { id: string; name: string | null } | null;
  actorRoleKeys: string[];
  action: string;
  targetType: string | null;
  targetLabel: string | null;
  targetUser: { id: string; name: string | null } | null;
  reason: string | null;
  ip: string | null;
}

/** One audit entry as CSV cells. No metadata: it can hold before/after values. */
export function auditCsvRow(r: AuditExportRow): string[] {
  return [
    csvCell(r.seq),
    csvCell(r.at),
    csvCell(
      r.actorType === 'SYSTEM'
        ? 'النظام'
        : (r.actor?.name ?? r.actor?.id ?? ''),
    ),
    csvCell(r.actorRoleKeys.join(' ')),
    csvCell(r.action),
    csvCell(r.targetType),
    csvCell(r.targetLabel),
    csvCell(r.targetUser?.name ?? r.targetUser?.id ?? ''),
    csvCell(r.reason),
    csvCell(r.ip),
  ];
}

/** The file: BOM (Arabic in Excel), header, then rows, CRLF. */
export function csvFile(headers: string[], rows: string[][]): string {
  return (
    '\uFEFF' +
    [headers.map(csvCell).join(','), ...rows.map((r) => r.join(','))].join(
      '\r\n',
    )
  );
}

/** «buyootna-users-2026-12-23.csv», the Kuwait day it was asked for. */
export function exportFileName(
  dataset: ExportDataset,
  createdAt: Date,
): string {
  const day = new Date(createdAt.getTime() + 3 * 3600_000)
    .toISOString()
    .slice(0, 10);
  return `${DATASETS[dataset].fileName}-${day}.csv`;
}
