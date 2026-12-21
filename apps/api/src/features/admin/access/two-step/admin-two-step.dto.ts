import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsOptional, IsString, MaxLength } from 'class-validator';

/** A 6-digit code from the authenticator app, or a backup code (XXXXX-XXXXX). */
export class AdminTwoStepCodeDto {
  @ApiProperty({ example: '123456' })
  @IsString()
  @MaxLength(20)
  code!: string;
}

/** POST /admin/session: the code, when the admin has 2-step on. */
export class AdminSessionDto {
  @ApiPropertyOptional({ example: '123456' })
  @IsOptional()
  @IsString()
  @MaxLength(20)
  code?: string;
}

/** DELETE /admin/team/:userId/two-step: why (kept in the audit log). */
export class AdminTwoStepResetDto {
  @ApiPropertyOptional({ example: 'فقد هاتفه' })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;
}
