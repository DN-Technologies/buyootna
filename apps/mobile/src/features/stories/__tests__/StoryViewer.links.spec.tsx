import { render } from '@testing-library/react-native';

import {
  author,
  mockRefetch,
  mockState,
  setupStoryViewer,
  story,
  STORY_LINK_MARGIN_MS,
  StoryViewer,
} from './storyViewer.harness';

describe('StoryViewer: links about to expire', () => {
  setupStoryViewer();

  describe('links about to expire', () => {
    const soon = (ms: number) => new Date(Date.now() + ms).toISOString();

    it('are renewed before the story is shown (screen left open)', async () => {
      mockState.authors = [author('a1', [story('s1', { urlExpiresAt: soon(STORY_LINK_MARGIN_MS - 1000) })])];
      await render(<StoryViewer authorId="a1" source="feed" />);
      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });

    it('only once per story, however often it renders', async () => {
      mockState.authors = [author('a1', [story('s1', { urlExpiresAt: soon(0) })])];
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await screen.rerender(<StoryViewer authorId="a1" source="feed" />);
      expect(mockRefetch).toHaveBeenCalledTimes(1);
    });

    it('links with time left are used as they are', async () => {
      mockState.authors = [author('a1', [story('s1', { urlExpiresAt: soon(STORY_LINK_MARGIN_MS + 60_000) })])];
      await render(<StoryViewer authorId="a1" source="feed" />);
      expect(mockRefetch).not.toHaveBeenCalled();
    });
  });
});
