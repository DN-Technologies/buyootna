import apiClient from '@/shared/api/api';

// Business Stories B2 «استطلاع». 404 while the `business-stories` flag is off for the account.

const BASE = '/business-stories/stories';

/** What the author writes when publishing (inside the publish body). */
export interface StoryPollInput {
  question: string;
  options: string[];
  showResults: boolean;
}

/**
 * A poll as the active profile sees it. `counts` (votes per answer) is
 * there for the author, and for a voter once they've voted if the author
 * shows results; otherwise null.
 */
export interface StoryPoll {
  storyId: string;
  question: string;
  options: string[];
  showResults: boolean;
  mine: boolean;
  myVote: number | null;
  total: number | null;
  counts: number[] | null;
}

export interface PollVoter {
  identityId: string;
  name: string;
  avatarUrl: string | null;
  option: number;
  at: string;
}

export const storyPollsService = {
  /** The polls on these stories (only those the profile may see). */
  forStories: async (storyIds: string[]): Promise<StoryPoll[]> => {
    if (storyIds.length === 0) return [];
    const response = await apiClient.get<{ polls: StoryPoll[] }>(`${BASE}/polls`, {
      params: { storyIds: storyIds.join(',') },
    });
    return response.data.polls;
  },
  /** Votes once; a vote is never changed (the poll comes back as it is). */
  vote: async (storyId: string, option: number): Promise<StoryPoll> => {
    const response = await apiClient.post<StoryPoll>(`${BASE}/${storyId}/poll/votes`, {
      option,
    });
    return response.data;
  },
  /** Who voted, and for what: the author's own story only. */
  voters: async (
    storyId: string,
    cursor?: string,
  ): Promise<{ items: PollVoter[]; nextCursor: string | null }> => {
    const response = await apiClient.get<{ items: PollVoter[]; nextCursor: string | null }>(
      `${BASE}/${storyId}/poll/voters`,
      { params: cursor ? { cursor } : {} },
    );
    return response.data;
  },
};
