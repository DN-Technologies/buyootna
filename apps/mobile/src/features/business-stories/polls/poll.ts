import type { StoryPollInput } from '@/shared/api/storyPolls.service';

/** The API's limits (apps/api business-stories/polls/story-poll.dto.ts). */
export const POLL_QUESTION_MAX = 80;
export const POLL_OPTION_MAX = 25;
export const POLL_OPTIONS_MIN = 2;
export const POLL_OPTIONS_MAX = 4;

export type PollDraft = StoryPollInput;

export const EMPTY_POLL: PollDraft = { question: '', options: ['', ''], showResults: true };

/** The draft as it's sent: trimmed; null while it can't be published. */
export function readyPoll(draft: PollDraft): PollDraft | null {
  const question = draft.question.trim();
  const options = draft.options.map((o) => o.trim());
  if (!question || question.length > POLL_QUESTION_MAX) return null;
  if (options.length < POLL_OPTIONS_MIN || options.length > POLL_OPTIONS_MAX) return null;
  if (options.some((o) => !o || o.length > POLL_OPTION_MAX)) return null;
  if (new Set(options).size !== options.length) return null;
  return { question, options, showResults: draft.showResults };
}

/**
 * Whole percentages that add up to 100 (largest remainder), so three
 * equal answers show 34/33/33 rather than 33/33/33.
 */
export function percentages(counts: number[]): number[] {
  const total = counts.reduce((a, b) => a + b, 0);
  if (total === 0) return counts.map(() => 0);
  const raw = counts.map((c) => (c * 100) / total);
  const floors = raw.map(Math.floor);
  let left = 100 - floors.reduce((a, b) => a + b, 0);
  const order = raw
    .map((r, i) => ({ i, rest: r - Math.floor(r) }))
    .sort((a, b) => b.rest - a.rest || a.i - b.i);
  for (const { i } of order) {
    if (left <= 0) break;
    floors[i] += 1;
    left -= 1;
  }
  return floors;
}
