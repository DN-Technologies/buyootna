import { useState } from 'react';

import { useStoryDetails } from '@/features/business-stories/details/useStoryDetails';
import { useStoryInterest } from '@/features/business-stories/interest/useStoryInterest';
import { useStoryPolls } from '@/features/business-stories/polls/useStoryPolls';
import { useStoryQuestions } from '@/features/business-stories/questions/useStoryQuestions';
import type { StoryPoll } from '@/shared/api/storyPolls.service';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';

import type { StoryAuthorStories } from '../types';

/**
 * Business Stories in the viewer, on someone else's stories and with the
 * `business-stories` flag on: «مهتم» (C1) and «اطلب تفاصيل» (C2). `on` is
 * false otherwise, and nothing is asked for. Polls (B2) and questions (C3)
 * show on the author's own stories too (results, voters, public answers,
 * waiting questions), so `pollsOn` is the flag alone.
 */
export function useStoryViewerBusiness(params: {
  author: StoryAuthorStories | null | undefined;
  isMine: boolean;
  notify: (message: string) => void;
}) {
  const flagOn = useFeatureFlag('business-stories');
  const on = flagOn && !params.isMine;
  const interest = useStoryInterest(
    (params.author?.stories ?? []).map((s) => s.id),
    on,
    params.notify,
  );
  // The «اطلب تفاصيل» sheet's number is asked for only while it is open
  const [detailsOpen, setDetailsOpen] = useState(false);
  const details = useStoryDetails(detailsOpen, params.notify);
  const { displayName } = useIdentity();
  const pollsOn = flagOn;
  const polls = useStoryPolls(
    (params.author?.stories ?? []).map((s) => s.id),
    pollsOn,
    params.notify,
  );
  // The author's poll whose «المصوّتون» sheet is open
  const [votersOf, setVotersOf] = useState<StoryPoll | null>(null);
  // C3 «الأسئلة» (own stories too: public answers, waiting ones)
  const questions = useStoryQuestions(
    (params.author?.stories ?? []).map((s) => s.id),
    flagOn,
    params.notify,
  );
  // The story whose «اسأل» / «أسئلة وأجوبة» sheet is open
  const [askFor, setAskFor] = useState<string | null>(null);
  const [answersFor, setAnswersFor] = useState<string | null>(null);
  // B3: the story whose «حجز معاينة» sheet is open (its slots load then)
  const [viewingFor, setViewingFor] = useState<string | null>(null);
  return {
    on,
    interest,
    details,
    detailsOpen,
    setDetailsOpen,
    displayName,
    pollsOn,
    polls,
    votersOf,
    setVotersOf,
    questions,
    askFor,
    setAskFor,
    answersFor,
    setAnswersFor,
    viewingFor,
    setViewingFor,
  };
}

export type StoryViewerBusiness = ReturnType<typeof useStoryViewerBusiness>;
