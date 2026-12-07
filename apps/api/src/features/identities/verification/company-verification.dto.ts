import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsIn,
  IsISO8601,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

/** «رقم الرخصة»: 5 to 10 digits. */
export const LICENSE_NUMBER_PATTERN = /^\d{5,10}$/;

/**
 * «تقديم طلب توثيق» (multipart, with the `license` file). On a resubmit only
 * the fields the admin sent back are read.
 */
export class SubmitVerificationDto {
  // 5 to 10 digits (owner; QA: one digit and 50+ went through)
  @ApiPropertyOptional({
    description: 'رقم الرخصة (required on submit): 5–10 digits',
  })
  @IsOptional()
  @IsString()
  @Matches(LICENSE_NUMBER_PATTERN, {
    message: 'رقم الرخصة يجب أن يكون من 5 إلى 10 أرقام',
  })
  licenseNumber?: string;

  @ApiPropertyOptional({ description: 'النشاط' })
  @IsOptional()
  @IsString()
  @MaxLength(100)
  licenseActivity?: string;

  @ApiPropertyOptional({ description: 'تاريخ انتهاء الرخصة (display text)' })
  @IsOptional()
  @IsString()
  @MaxLength(50)
  licenseExpiry?: string;

  @ApiPropertyOptional({
    description:
      'The expiry as an ISO date (sent with licenseExpiry). Without it the text is read as a date',
  })
  @IsOptional()
  @IsISO8601()
  licenseExpiryDate?: string;

  @ApiPropertyOptional({
    enum: ['NEW', 'RENEWAL'],
    description:
      'RENEWAL: «تحديث البيانات» of a verified account whose licence expires within 30 days. Number and activity stay; licenseExpiry is required, the image optional',
  })
  @IsOptional()
  @IsIn(['NEW', 'RENEWAL'])
  kind?: 'NEW' | 'RENEWAL';
}

/** The admin's reason per field it sends back (any subset). */
export class VerificationIssuesDto {
  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  licenseFile?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  licenseNumber?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  licenseActivity?: string;

  @ApiPropertyOptional()
  @IsOptional()
  @IsString()
  @MaxLength(300)
  licenseExpiry?: string;

  @ApiPropertyOptional({ description: 'A general note' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class VerificationRequestResponseDto {
  @ApiProperty() id!: string;
  @ApiProperty({ enum: ['PENDING', 'CHANGES_REQUESTED', 'APPROVED'] })
  status!: string;
  @ApiProperty({ enum: ['NEW', 'RENEWAL'] }) kind!: string;
  @ApiProperty({ nullable: true }) licenseActivity!: string | null;
  @ApiProperty() licenseNumber!: string;
  @ApiProperty({ nullable: true }) licenseExpiry!: string | null;
  @ApiProperty({ nullable: true }) licenseExpiresAt!: Date | null;
  @ApiProperty() licenseFileUrl!: string;
  @ApiProperty({ nullable: true }) licenseFileName!: string | null;
  @ApiProperty({ nullable: true }) licenseFileSize!: number | null;
  @ApiProperty({ nullable: true }) licenseFileType!: string | null;
  @ApiProperty({
    nullable: true,
    type: VerificationIssuesDto,
    description: 'What the admin asked to fix, a reason per field',
  })
  issues!: VerificationIssuesDto | null;
  @ApiProperty() submittedAt!: Date;
  @ApiProperty({ nullable: true }) reviewedAt!: Date | null;
  @ApiProperty() createdAt!: Date;
}

export class VerifiedLicenseDto {
  @ApiProperty({ nullable: true }) licenseNumber!: string | null;
  @ApiProperty({ nullable: true }) licenseActivity!: string | null;
  @ApiProperty({ nullable: true }) licenseExpiry!: string | null;
  @ApiProperty({ nullable: true }) licenseExpiresAt!: Date | null;
}

export class MyVerificationResponseDto {
  @ApiProperty() isVerified!: boolean;
  @ApiProperty({
    description:
      'Verified, the licence expires within 30 days and no request is open: «تحديث البيانات»',
  })
  renewalDue!: boolean;
  @ApiProperty({
    nullable: true,
    type: VerifiedLicenseDto,
    description: 'The verified licence (null when not verified)',
  })
  license!: VerifiedLicenseDto | null;
  @ApiProperty({ nullable: true, type: VerificationRequestResponseDto })
  request!: VerificationRequestResponseDto | null;
}
