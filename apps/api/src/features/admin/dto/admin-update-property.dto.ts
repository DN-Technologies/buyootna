import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsBoolean,
  IsDateString,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
} from 'class-validator';

export class AdminUpdatePropertyDto {
  @IsOptional()
  @IsBoolean()
  isHidden?: boolean;

  @IsOptional()
  @IsBoolean()
  isFeatured?: boolean;

  @IsOptional()
  @IsDateString()
  featuredUntil?: string;

  @IsOptional()
  @IsIn(['DRAFT', 'ACTIVE', 'REJECTED', 'EXPIRED', 'CLOSED'])
  status?: 'DRAFT' | 'ACTIVE' | 'REJECTED' | 'EXPIRED' | 'CLOSED';

  @ApiPropertyOptional({
    description: 'Why the ad is hidden or republished (kept in the log)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @ApiPropertyOptional({
    description: "Email the ad's owner about a hide or republish",
  })
  @IsOptional()
  @IsBoolean()
  notifyEmail?: boolean;

  @ApiPropertyOptional({
    description: "Notify the ad's owner in the app about a hide or republish",
  })
  @IsOptional()
  @IsBoolean()
  notifyApp?: boolean;
}
