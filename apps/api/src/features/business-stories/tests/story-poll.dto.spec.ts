import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';

import { PublishStoryDto } from '../../stories/dto/publish-story.dto';
import {
  PollVoteDto,
  PollVotersQueryDto,
  StoryPollDto,
} from '../polls/story-poll.dto';

const errorsOf = async <T extends object>(cls: new () => T, plain: object) =>
  (await validate(plainToInstance(cls, plain))).map((e) => e.property);

describe('B2 poll DTOs', () => {
  const ok = { question: ' شقة أو فيلا؟ ', options: [' شقة', 'فيلا '] };

  it('takes a question and 2–4 answers, trimmed', async () => {
    const dto = plainToInstance(StoryPollDto, ok);
    expect(await validate(dto)).toEqual([]);
    expect(dto.question).toBe('شقة أو فيلا؟');
    expect(dto.options).toEqual(['شقة', 'فيلا']);
  });

  it.each([
    ['no question', { ...ok, question: '   ' }, 'question'],
    ['a long question', { ...ok, question: 'س'.repeat(81) }, 'question'],
    ['one answer', { ...ok, options: ['نعم'] }, 'options'],
    ['five answers', { ...ok, options: ['1', '2', '3', '4', '5'] }, 'options'],
    ['the same answer twice', { ...ok, options: ['نعم', ' نعم'] }, 'options'],
    ['an empty answer', { ...ok, options: ['نعم', '  '] }, 'options'],
    ['a long answer', { ...ok, options: ['نعم', 'ل'.repeat(26)] }, 'options'],
    [
      'show results not a boolean',
      { ...ok, showResults: 'yes' },
      'showResults',
    ],
  ])('refuses %s', async (_label, plain, field) => {
    expect(await errorsOf(StoryPollDto, plain)).toEqual([field]);
  });

  it('is checked inside the publish body', async () => {
    expect(
      await errorsOf(PublishStoryDto, { poll: { ...ok, options: ['x'] } }),
    ).toEqual(['poll']);
    expect(await errorsOf(PublishStoryDto, { poll: ok })).toEqual([]);
  });

  it.each([[-1], [4], [1.5], ['1']])('a vote refuses %p', async (option) => {
    expect(await errorsOf(PollVoteDto, { option })).toEqual(['option']);
  });

  it('voters: option and limit from the query string', async () => {
    const dto = plainToInstance(PollVotersQueryDto, {
      option: '2',
      limit: '10',
    });
    expect(await validate(dto)).toEqual([]);
    expect(dto).toMatchObject({ option: 2, limit: 10 });
    expect(await errorsOf(PollVotersQueryDto, { cursor: 'x' })).toEqual([
      'cursor',
    ]);
  });
});
