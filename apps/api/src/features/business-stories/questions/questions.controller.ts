import {
  Body,
  Controller,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  ParseUUIDPipe,
  Patch,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { AuthGuard } from '@nestjs/passport';
import { ApiOperation, ApiTags } from '@nestjs/swagger';

import { CurrentUser } from '../../../core/decorators/current-user.decorator';
import { ApiAuth } from '../../../core/swagger/api-auth.decorator';
import { ApiCommonErrors } from '../../../core/swagger/api-common-errors.decorator';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { BusinessStoriesGuard } from '../business-stories.guard';
import {
  AnswerQuestionDto,
  AskQuestionDto,
  QuestionsInboxQueryDto,
  SetQuestionsDto,
  StoryQuestionsQueryDto,
} from './questions.dto';
import { QuestionsInboxService } from './questions-inbox.service';
import { QuestionsService } from './questions.service';

/**
 * Business Stories C3 «الأسئلة» on stories. 404 while the
 * `business-stories` flag is off for the caller.
 */
@ApiTags('Business Stories: questions')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/stories')
export class StoryQuestionsController {
  constructor(
    private readonly questions: QuestionsService,
    private readonly inbox: QuestionsInboxService,
  ) {}

  @Get('questions')
  @ApiOperation({
    summary:
      'Questions open on these stories, how many public answers, and (own stories) how many are waiting',
  })
  @ApiCommonErrors()
  forStories(
    @CurrentUser() u: RequestUser,
    @Query() query: StoryQuestionsQueryDto,
  ) {
    return this.questions.forStories(u, query.storyIds);
  }

  @Post(':id/questions')
  @ApiOperation({
    summary: 'Ask on a story the profile may see (questions open; 5 an hour)',
  })
  @ApiCommonErrors()
  ask(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AskQuestionDto,
  ) {
    return this.questions.ask(u, id, dto.body);
  }

  @Get(':id/questions/public')
  @ApiOperation({
    summary: '«أسئلة وأجوبة»: public answers, never who asked',
  })
  @ApiCommonErrors()
  publicAnswers(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
  ) {
    return this.questions.publicAnswers(u, id);
  }

  @Patch(':id/questions')
  @ApiOperation({ summary: 'Open or close questions on an own story' })
  @ApiCommonErrors()
  setEnabled(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: SetQuestionsDto,
  ) {
    return this.inbox.setEnabled(u, id, dto.enabled);
  }
}

/** The business's «الأسئلة» inbox. */
@ApiTags('Business Stories: questions')
@ApiAuth()
@UseGuards(AuthGuard('jwt'), BusinessStoriesGuard)
@Controller('business-stories/questions')
export class QuestionsInboxController {
  constructor(private readonly inbox: QuestionsInboxService) {}

  @Get()
  @ApiOperation({
    summary:
      'Questions on the profile’s stories by tab, newest first, with counts',
  })
  @ApiCommonErrors()
  list(@CurrentUser() u: RequestUser, @Query() query: QuestionsInboxQueryDto) {
    return this.inbox.inbox(u, query);
  }

  @Post(':id/answer')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({
    summary:
      'Answer privately (a chat message) or publicly (on the story, without the asker); within 7 days of the story ending, publicly only while it is live',
  })
  @ApiCommonErrors()
  answer(
    @CurrentUser() u: RequestUser,
    @Param('id', ParseUUIDPipe) id: string,
    @Body() dto: AnswerQuestionDto,
  ) {
    return this.inbox.answer(u, id, dto.mode, dto.answer);
  }

  @Post(':id/hide')
  @HttpCode(HttpStatus.OK)
  @ApiOperation({ summary: 'Hide a question (and its public answer)' })
  @ApiCommonErrors()
  hide(@CurrentUser() u: RequestUser, @Param('id', ParseUUIDPipe) id: string) {
    return this.inbox.hide(u, id);
  }
}
