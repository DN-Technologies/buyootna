import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsEmail, IsOptional, IsString, Length, MaxLength } from 'class-validator';

export class TestingWipeDto {
  @ApiProperty({ example: 'buyootna-production' })
  @IsString()
  @MaxLength(64)
  confirm: string;

  @ApiProperty({ description: 'The DANGER password (not the sign-in one)' })
  @IsString()
  @MaxLength(200)
  dangerPassword: string;

  @ApiPropertyOptional({
    description:
      'With adminPassword: an admin account created after the wipe (default admin@buyootna.com)',
  })
  @IsOptional()
  @IsEmail()
  adminEmail?: string;

  @ApiPropertyOptional({
    description: 'The new admin password (12-72 characters); never shown back',
  })
  @IsOptional()
  @IsString()
  @Length(12, 72)
  adminPassword?: string;
}

export class TestingSeedDto {
  @ApiProperty({
    description: 'The password every seeded account signs in with',
  })
  @IsString()
  @Length(8, 72)
  password: string;
}
