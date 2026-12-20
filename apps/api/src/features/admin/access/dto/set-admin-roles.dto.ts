import { ApiProperty } from '@nestjs/swagger';
import { ArrayMaxSize, IsArray, IsString, Matches } from 'class-validator';

/** PUT /admin/team/:userId/roles: the admin's full set of roles (empty removes them all). */
export class SetAdminRolesDto {
  @ApiProperty({ type: [String], example: ['moderator'] })
  @IsArray()
  @ArrayMaxSize(20)
  @IsString({ each: true })
  @Matches(/^[a-z][a-z0-9_]{1,39}$/, { each: true })
  roleKeys!: string[];
}
