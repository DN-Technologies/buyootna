import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional, IsString, MaxLength } from 'class-validator';

export class AdminRemovePropertyDto {
  @ApiPropertyOptional({
    description: 'Why the ad is deleted (kept in the log)',
  })
  @IsOptional()
  @IsString()
  @MaxLength(500)
  reason?: string;

  @ApiPropertyOptional({ description: "Email the ad's owner" })
  @IsOptional()
  @IsBoolean()
  notifyEmail?: boolean;

  @ApiPropertyOptional({ description: "Notify the ad's owner in the app" })
  @IsOptional()
  @IsBoolean()
  notifyApp?: boolean;
}
