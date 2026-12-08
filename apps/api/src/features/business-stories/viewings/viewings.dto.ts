import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  ArrayMaxSize,
  IsArray,
  IsDateString,
  IsIn,
  IsInt,
  Max,
  Min,
  Validate,
  ValidateNested,
  ValidatorConstraint,
  type ValidatorConstraintInterface,
  type ValidationArguments,
} from 'class-validator';

export const SLOT_LENGTHS = [15, 30, 45, 60, 90, 120] as const;

@ValidatorConstraint({ name: 'endAfterStart' })
class EndAfterStart implements ValidatorConstraintInterface {
  validate(end: number, args: ValidationArguments) {
    return end > (args.object as ViewingWindowDto).startMinute;
  }
  defaultMessage() {
    return 'وقت النهاية يجب أن يكون بعد البداية';
  }
}

export class ViewingWindowDto {
  @ApiProperty({
    minimum: 0,
    maximum: 6,
    description: '0 = Sunday … 6 = Saturday',
  })
  @IsInt()
  @Min(0)
  @Max(6)
  weekday: number;

  @ApiProperty({
    minimum: 0,
    maximum: 1425,
    description: 'Minutes after midnight, Kuwait time',
  })
  @IsInt()
  @Min(0)
  @Max(1425)
  startMinute: number;

  @ApiProperty({ minimum: 15, maximum: 1440 })
  @IsInt()
  @Min(15)
  @Max(1440)
  @Validate(EndAfterStart)
  endMinute: number;
}

/** The business's weekly hours, replaced as a whole. */
export class SetViewingAvailabilityDto {
  @ApiProperty({ enum: SLOT_LENGTHS, description: 'Minutes per viewing' })
  @IsIn(SLOT_LENGTHS)
  slotMinutes: number;

  @ApiProperty({ type: [ViewingWindowDto], maxItems: 21 })
  @IsArray()
  @ArrayMaxSize(21)
  @ValidateNested({ each: true })
  @Type(() => ViewingWindowDto)
  windows: ViewingWindowDto[];
}

export class BookViewingDto {
  @ApiProperty({ description: 'One of the free slots (ISO time)' })
  @IsDateString()
  scheduledAt: string;
}
