import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PublishStoryDto } from '../../stories/dto/publish-story.dto';
import {
  AnswerQuestionDto,
  AskQuestionDto,
  QuestionsInboxQueryDto,
  SetQuestionsDto,
} from '../questions/questions.dto';

const errorsOf = async <T extends object>(cls: new () => T, plain: object) =>
  (await validate(plainToInstance(cls, plain))).map((e) => e.property);

describe('C3 question DTOs', () => {
  it('a question: trimmed, 1–300', async () => {
    const dto = plainToInstance(AskQuestionDto, { body: '  كم السعر؟ ' });
    expect(await validate(dto)).toEqual([]);
    expect(dto.body).toBe('كم السعر؟');
    expect(await errorsOf(AskQuestionDto, { body: '   ' })).toEqual(['body']);
    expect(await errorsOf(AskQuestionDto, { body: 'س'.repeat(301) })).toEqual([
      'body',
    ]);
  });

  it('an answer: PRIVATE or PUBLIC, 1–500', async () => {
    expect(
      await errorsOf(AnswerQuestionDto, { mode: 'PUBLIC', answer: 'نعم' }),
    ).toEqual([]);
    expect(
      await errorsOf(AnswerQuestionDto, { mode: 'LOUD', answer: 'نعم' }),
    ).toEqual(['mode']);
    expect(
      await errorsOf(AnswerQuestionDto, {
        mode: 'PRIVATE',
        answer: 'ج'.repeat(501),
      }),
    ).toEqual(['answer']);
  });

  it('inbox tabs and paging', async () => {
    const dto = plainToInstance(QuestionsInboxQueryDto, {
      tab: 'HIDDEN',
      limit: '10',
    });
    expect(await validate(dto)).toEqual([]);
    expect(dto.limit).toBe(10);
    expect(await errorsOf(QuestionsInboxQueryDto, { tab: 'ALL' })).toEqual([
      'tab',
    ]);
  });

  it('open/close takes a boolean; publish takes questionsEnabled', async () => {
    expect(await errorsOf(SetQuestionsDto, { enabled: 'yes' })).toEqual([
      'enabled',
    ]);
    expect(await errorsOf(PublishStoryDto, { questionsEnabled: true })).toEqual(
      [],
    );
    expect(await errorsOf(PublishStoryDto, { questionsEnabled: 1 })).toEqual([
      'questionsEnabled',
    ]);
  });
});
