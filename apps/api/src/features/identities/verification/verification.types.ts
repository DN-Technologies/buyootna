import {
  CompanyVerificationRequest,
  VerificationKind,
  VerificationStatus,
} from '@prisma/client';
import { VerificationIssuesDto } from './company-verification.dto';

// «تحديث البيانات» and its 30-day reminder, OFF until an admin turns it on
// (production has real accounts: the first reminder run would reach every
// verified licence near or past its expiry at once). Migration
// 20261207130000_license_renewal_flag adds it, OFF.
export const LICENSE_RENEWAL_FLAG = 'license-renewal';

// Where licence images are stored
export const LICENSE_FOLDER = 'company-licenses';

/** The fields the admin can send back, each with its own reason. */
export const VERIFICATION_FIELDS = [
  'licenseFile',
  'licenseNumber',
  'licenseActivity',
  'licenseExpiry',
] as const;
export type VerificationField = (typeof VERIFICATION_FIELDS)[number];
// The reason per field, plus an optional general `note`
export type VerificationIssues = Partial<
  Record<VerificationField | 'note', string>
>;

// A request the company or the admin still has to act on
export const OPEN_STATUSES: VerificationStatus[] = [
  VerificationStatus.PENDING,
  VerificationStatus.CHANGES_REQUESTED,
];

export const isOpen = (status: VerificationStatus) =>
  OPEN_STATUSES.includes(status);

export interface VerificationRequestView {
  id: string;
  status: VerificationStatus;
  kind: VerificationKind;
  licenseActivity: string | null;
  licenseNumber: string;
  licenseExpiry: string | null;
  licenseExpiresAt: Date | null;
  licenseFileUrl: string;
  licenseFileName: string | null;
  licenseFileSize: number | null;
  licenseFileType: string | null;
  issues: VerificationIssues | null;
  submittedAt: Date;
  reviewedAt: Date | null;
  createdAt: Date;
}

export function toVerificationView(
  row: CompanyVerificationRequest,
): VerificationRequestView {
  return {
    id: row.id,
    status: row.status,
    kind: row.kind,
    licenseActivity: row.licenseActivity,
    licenseNumber: row.licenseNumber,
    licenseExpiry: row.licenseExpiry,
    licenseExpiresAt: row.licenseExpiresAt,
    licenseFileUrl: row.licenseFileUrl,
    licenseFileName: row.licenseFileName,
    licenseFileSize: row.licenseFileSize,
    licenseFileType: row.licenseFileType,
    issues: (row.issues as VerificationIssues | null) ?? null,
    submittedAt: row.submittedAt,
    reviewedAt: row.reviewedAt,
    createdAt: row.createdAt,
  };
}

/** Keeps only known fields with a non-empty reason. */
export function cleanIssues(
  raw: VerificationIssuesDto | VerificationIssues | null | undefined,
): VerificationIssues {
  const issues: VerificationIssues = {};
  for (const key of [...VERIFICATION_FIELDS, 'note'] as const) {
    const reason = raw?.[key]?.trim();
    if (reason) issues[key] = reason;
  }
  return issues;
}

/** Name, size and type of the uploaded licence, as stored on the request. */
export const fileMeta = (file: Express.Multer.File) => ({
  licenseFileName: file.originalname || null,
  licenseFileSize: file.size ?? null,
  licenseFileType: file.mimetype || null,
});
