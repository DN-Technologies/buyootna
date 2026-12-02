import { ApiProperty } from '@nestjs/swagger';
import { IsInt, Max, Min } from 'class-validator';

/** What an admin may change on a company plan: its SMS invoice allowance. */
export class AdminUpdateCompanyPlanDto {
  @ApiProperty({
    example: 30,
    description:
      'SMS invoices to clients outside the app, for the whole period',
  })
  @IsInt({ message: 'عدد الرسائل يجب أن يكون رقماً صحيحاً' })
  @Min(0)
  @Max(10000)
  smsInvoiceAllowance: number;
}
