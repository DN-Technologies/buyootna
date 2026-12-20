import { ApiPropertyOptional } from '@nestjs/swagger';
import { IsBoolean, IsOptional } from 'class-validator';

export class ArchiveConversationDto {
  @ApiPropertyOptional({
    description:
      "Only for the ad or request the chat is about now: the other side's next message about anything else brings it back. Left out: the whole chat",
  })
  @IsOptional()
  @IsBoolean()
  onlyThisAd?: boolean;
}
