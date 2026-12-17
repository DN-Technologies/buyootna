import { ApiProperty } from '@nestjs/swagger';
import { IsIn } from 'class-validator';

export const CLOSE_OUTCOMES = ['DEAL', 'OTHER'] as const;
export type CloseOutcome = (typeof CLOSE_OUTCOMES)[number];

/** «تم البيع / التأجير / المبادلة» (by the ad's type), or another reason. */
export class CloseListingDto {
  @ApiProperty({ enum: CLOSE_OUTCOMES })
  @IsIn(CLOSE_OUTCOMES, { message: 'سبب الإغلاق غير صالح' })
  outcome: CloseOutcome;
}
