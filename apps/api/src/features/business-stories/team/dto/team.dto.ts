import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { IsIn, IsOptional, IsString, IsUUID, MaxLength } from 'class-validator';

import { STORY_CAPTION_MAX } from '../../../stories/stories.constants';

const ROLES = ['MANAGER', 'EDITOR'] as const;

export class InviteMemberDto {
  @ApiProperty({ description: 'A Kuwait mobile number' })
  @IsString()
  @MaxLength(20)
  phone!: string;

  @ApiProperty({ enum: ROLES })
  @IsIn(ROLES, { message: 'دور غير صالح' })
  role!: 'MANAGER' | 'EDITOR';
}

export class ChangeRoleDto {
  @ApiProperty({ enum: ROLES })
  @IsIn(ROLES, { message: 'دور غير صالح' })
  role!: 'MANAGER' | 'EDITOR';
}

/** A member's story: everyone sees it (no private audience for members). */
export class TeamPublishDto {
  @ApiPropertyOptional({ maxLength: STORY_CAPTION_MAX })
  @IsOptional()
  @IsString()
  @MaxLength(STORY_CAPTION_MAX)
  caption?: string;

  @ApiPropertyOptional({ description: "One of the business's own listings" })
  @IsOptional()
  @IsUUID('4', { message: 'إعلان غير صالح' })
  propertyId?: string;
}
