import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsIn, IsNumber, IsPositive, Max } from 'class-validator';

import {
  ANNUAL_RENT_MAX,
  INVESTMENT_PERIODS,
  INVESTMENT_TEXT,
  type InvestmentPeriod,
} from './investment.rules';

/**
 * Business Stories B8 «فرصة استثمارية»: the expected rent the author
 * enters. The price is the linked ad's own and the yield is the server's.
 */
export class StoryInvestmentDto {
  @ApiProperty({ description: 'Expected rent, KWD, for the period below' })
  @Type(() => Number)
  @IsNumber({ maxDecimalPlaces: 3 }, { message: INVESTMENT_TEXT.rent })
  @IsPositive({ message: INVESTMENT_TEXT.rent })
  @Max(ANNUAL_RENT_MAX, { message: INVESTMENT_TEXT.tooHigh })
  rent!: number;

  @ApiProperty({ enum: INVESTMENT_PERIODS })
  @IsIn(INVESTMENT_PERIODS, { message: 'اختر شهري أو سنوي' })
  period!: InvestmentPeriod;
}
