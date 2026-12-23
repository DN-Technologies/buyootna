import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Post,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import { SaveTemplateDto } from './dto/story-overlay.dto';
import { TemplatesService } from './templates.service';

/** Business Stories F4 «قوالب» (404 while `business-stories` is off). */
@ApiTags('Business Stories: templates')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/templates')
export class TemplatesController {
  constructor(private readonly templates: TemplatesService) {}

  @Get()
  @ApiOperation({ summary: "The built-in templates and the business's own" })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser) {
    return this.templates.list(u);
  }

  @Post()
  @ApiOperation({ summary: '«حفظ كقالب»: one of «قوالبي» (20 at most)' })
  @ApiCommonErrors()
  save(@CurrentUser() u: RequestUser, @Body() dto: SaveTemplateDto) {
    return this.templates.save(u, dto);
  }

  @Delete(':id')
  @HttpCode(HttpStatus.NO_CONTENT)
  @ApiCommonErrors()
  async remove(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    await this.templates.remove(u, id);
  }
}
