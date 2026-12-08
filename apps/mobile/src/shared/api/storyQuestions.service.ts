import apiClient from '@/shared/api/api';

// Business Stories C3 «الأسئلة». 404 while the `business-stories` flag is off for the account.

const STORIES = '/business-stories/stories';
const INBOX = '/business-stories/questions';

/** «الأسئلة» on a story as the active profile sees it. */
export interface StoryQuestionsState {
  storyId: string;
  enabled: boolean;
  mine: boolean;
  publicCount: number;
  pendingCount: number | null;
}

/** A public answer: never who asked. */
export interface PublicAnswer {
  id: string;
  question: string;
  answer: string;
  answeredAt: string;
}

export type QuestionState = 'PENDING' | 'ANSWERED_PRIVATE' | 'ANSWERED_PUBLIC' | 'HIDDEN';
export type InboxTab = 'PENDING' | 'ANSWERED' | 'HIDDEN';
export type AnswerMode = 'PRIVATE' | 'PUBLIC';

export interface InboxQuestion {
  id: string;
  body: string;
  state: QuestionState;
  answer: string | null;
  answeredAt: string | null;
  createdAt: string;
  asker: { identityId: string; name: string; avatarUrl: string | null };
  story: { id: string; caption: string | null; live: boolean };
  canAnswer: boolean;
  canAnswerPublicly: boolean;
}

export interface InboxPage {
  items: InboxQuestion[];
  nextCursor: string | null;
  counts: Record<InboxTab, number>;
}

export const storyQuestionsService = {
  forStories: async (storyIds: string[]): Promise<StoryQuestionsState[]> => {
    if (storyIds.length === 0) return [];
    const response = await apiClient.get<{ stories: StoryQuestionsState[] }>(
      `${STORIES}/questions`,
      { params: { storyIds: storyIds.join(',') } },
    );
    return response.data.stories;
  },
  ask: async (storyId: string, body: string): Promise<void> => {
    await apiClient.post(`${STORIES}/${storyId}/questions`, { body });
  },
  publicAnswers: async (storyId: string): Promise<PublicAnswer[]> => {
    const response = await apiClient.get<{ items: PublicAnswer[] }>(
      `${STORIES}/${storyId}/questions/public`,
    );
    return response.data.items;
  },
  setEnabled: async (storyId: string, enabled: boolean): Promise<void> => {
    await apiClient.patch(`${STORIES}/${storyId}/questions`, { enabled });
  },
  inbox: async (tab: InboxTab, cursor?: string): Promise<InboxPage> => {
    const response = await apiClient.get<InboxPage>(INBOX, {
      params: { tab, ...(cursor ? { cursor } : {}) },
    });
    return response.data;
  },
  answer: async (id: string, mode: AnswerMode, answer: string): Promise<InboxQuestion> => {
    const response = await apiClient.post<InboxQuestion>(`${INBOX}/${id}/answer`, {
      mode,
      answer,
    });
    return response.data;
  },
  hide: async (id: string): Promise<InboxQuestion> => {
    const response = await apiClient.post<InboxQuestion>(`${INBOX}/${id}/hide`);
    return response.data;
  },
};
