import { ApiProperty } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { ArrayMaxSize, IsArray, IsUUID } from 'class-validator';

export class InterestMineQueryDto {
  @ApiProperty({
    type: [String],
    description: 'Story ids, comma-separated (up to 50)',
  })
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string'
      ? value.split(',').filter(Boolean)
      : Array.isArray(value)
        ? (value as unknown[])
        : [],
  )
  @IsArray()
  @ArrayMaxSize(50)
  @IsUUID('4', { each: true })
  storyIds: string[];
}
