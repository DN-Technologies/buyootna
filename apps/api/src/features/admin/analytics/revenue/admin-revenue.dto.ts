import { ApiPropertyOptional } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsBoolean, IsOptional } from 'class-validator';
import { AdminActivityQueryDto } from '../admin-activity.dto';

/** GET /admin/analytics/revenue: Kuwait days, both ends included. */
export class AdminRevenueQueryDto extends AdminActivityQueryDto {
  @ApiPropertyOptional({
    description:
      'Leave out admin, App Store review and test accounts. Default false: the totals are the same as «الاشتراكات والفواتير»',
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    value === 'true' ? true : value === 'false' ? false : value,
  )
  @IsBoolean({ message: 'excludeInternal: true أو false' })
  excludeInternal?: boolean;
}
