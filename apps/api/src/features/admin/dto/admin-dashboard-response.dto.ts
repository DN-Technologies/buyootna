import { ApiProperty } from '@nestjs/swagger';

const CHANGE_NOTE =
  'Change in %, one decimal; null when the comparison value is 0 (the admin shows «جديد», or no change when both are 0)';

class AdminDashboardMetricsDto {
  @ApiProperty({
    description:
      'Accounts now, without internal accounts (admins, App Store review accounts, QA test numbers)',
  })
  totalUsers: number;

  @ApiProperty({
    description: 'Accounts created before the start of this Kuwait month',
  })
  totalUsersPrevious: number;

  @ApiProperty({ nullable: true, type: Number, description: CHANGE_NOTE })
  totalUsersChangePct: number | null;

  @ApiProperty({
    description:
      'Companies on their free trial now: a TRIAL period running and no paid period',
  })
  companyTrials: number;

  @ApiProperty({
    description:
      'Companies on their free trial at the start of this Kuwait month',
  })
  companyTrialsPrevious: number;

  @ApiProperty({ nullable: true, type: Number, description: CHANGE_NOTE })
  companyTrialsChangePct: number | null;

  @ApiProperty({
    description:
      'KWD of PAID invoices with paidAt from the start of this Kuwait month until now',
  })
  revenueTotal: number;

  @ApiProperty({
    description:
      'KWD of PAID invoices over the same stretch of last month (its start + the time elapsed this month)',
  })
  revenuePrevious: number;

  @ApiProperty({ nullable: true, type: Number, description: CHANGE_NOTE })
  revenueChangePct: number | null;

  @ApiProperty({
    description: 'PENDING reports created since midnight Kuwait time today',
  })
  newReportsCount: number;
}

class AdminDashboardPeriodDto {
  @ApiProperty({ example: 'Asia/Kuwait' })
  timeZone: string;

  @ApiProperty({
    enum: ['SATURDAY'],
    description: 'Provisional (owner decision D9)',
  })
  weekStartsOn: string;

  @ApiProperty()
  monthStart: Date;

  @ApiProperty()
  previousMonthStart: Date;

  @ApiProperty()
  previousMonthSameSpanEnd: Date;
}

class AdminDashboardUsersByTypeDto {
  @ApiProperty()
  individual: number;

  @ApiProperty()
  company: number;

  @ApiProperty()
  office: number;
}

class AdminDashboardRevenueMonthDto {
  @ApiProperty({ description: 'Kuwait calendar month, in Arabic' })
  month: string;

  @ApiProperty()
  year: number;

  @ApiProperty()
  amount: number;
}

class AdminDashboardRecentRegistrationDto {
  @ApiProperty({ description: 'The profile (identity) this row is about' })
  id: string;

  @ApiProperty({ description: 'The account the profile belongs to' })
  userId: string;

  @ApiProperty()
  name: string;

  @ApiProperty()
  email: string;

  @ApiProperty({ enum: ['فرد', 'شركة', 'مكتب عقاري'] })
  accountType: string;

  @ApiProperty({ nullable: true })
  planName: string | null;

  @ApiProperty()
  createdAt: Date;
}

class AdminDashboardPendingVerificationDto {
  @ApiProperty()
  identityId: string;

  @ApiProperty()
  name: string;

  @ApiProperty({ enum: ['شركة', 'مكتب عقاري'] })
  type: string;

  @ApiProperty({ nullable: true })
  licenseNumber: string | null;

  @ApiProperty({ nullable: true })
  licenseActivity: string | null;

  @ApiProperty({ nullable: true })
  licenseExpiry: string | null;

  @ApiProperty({
    nullable: true,
    description: 'The uploaded licence (image or PDF) to review',
  })
  licenseFileUrl: string | null;

  @ApiProperty({ nullable: true })
  logoUrl: string | null;

  @ApiProperty()
  createdAt: Date;
}

export class AdminDashboardResponseDto {
  @ApiProperty({ type: AdminDashboardMetricsDto })
  metrics: AdminDashboardMetricsDto;

  @ApiProperty({ type: AdminDashboardUsersByTypeDto })
  usersByType: AdminDashboardUsersByTypeDto;

  @ApiProperty({ type: [AdminDashboardRevenueMonthDto] })
  revenueByMonth: AdminDashboardRevenueMonthDto[];

  @ApiProperty({ type: [AdminDashboardRecentRegistrationDto] })
  recentRegistrations: AdminDashboardRecentRegistrationDto[];

  @ApiProperty({ type: [AdminDashboardPendingVerificationDto] })
  pendingVerifications: AdminDashboardPendingVerificationDto[];

  @ApiProperty({ type: AdminDashboardPeriodDto })
  period: AdminDashboardPeriodDto;

  @ApiProperty({
    description: 'Internal accounts left out of every number above',
  })
  excludedAccounts: number;

  @ApiProperty({ description: 'When these numbers were computed' })
  generatedAt: Date;
}
