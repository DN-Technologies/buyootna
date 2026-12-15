/* eslint-disable @typescript-eslint/no-require-imports */
import { act, fireEvent, render, waitFor } from '@testing-library/react-native';

import {
  loadImage,
  mockMarkViewed,
  mockRouter,
  mockState,
  setupStoryViewer,
  storiesService,
  story,
  STORY_VIEW_AFTER_MS,
  StoryViewer,
} from './storyViewer.harness';

describe('StoryViewer: the author’s own stories', () => {
  setupStoryViewer();

  describe('own stories (source=mine)', () => {
    beforeEach(() => {
      mockState.authors = [];
      mockState.mine = {
        data: {
          stories: [
            { ...story('m1', { viewed: true }), viewCount: 3 },
            { ...story('m2', { viewed: true }), viewCount: 0 },
          ],
        },
        isLoading: false,
        isFetched: true,
        refetch: jest.fn().mockResolvedValue(undefined),
      };
      mockState.viewers = [
        { identityId: 'v1', type: 'INDIVIDUAL', name: 'مشاهد أول', avatarUrl: null, isVerified: false, viewedAt: '2026-10-20T11:00:00.000Z' },
      ];
    });

    it('shows «حالتي» and the view count instead of a reply', async () => {
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      expect(screen.getByTestId('story-author-name')).toHaveTextContent('حالتي');
      expect(screen.getByTestId('story-viewers')).toHaveTextContent('3');
      expect(screen.queryByTestId('story-reply')).toBeNull();
    });

    it('+ on the avatar posts another story', async () => {
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-add-mine'));
      });
      expect(mockRouter.push).toHaveBeenCalledWith('/stories/new');
    });

    it('share sends an invitation to follow the profile', async () => {
      const { Share } = require('react-native');
      const share = jest.spyOn(Share, 'share').mockResolvedValue({ action: 'sharedAction' });
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-share'));
      });
      expect(share).toHaveBeenCalledWith({
        title: 'شركتي',
        message: 'تابع شركتي على بيوتنا\nhttps://buyootna.com/companies/co-me',
      });
    });

    it('opens the viewer list', async () => {
      const { present } = require('@gorhom/bottom-sheet');
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-viewers'));
      });
      expect(present).toHaveBeenCalled();
      expect(screen.getByTestId('viewers-title')).toHaveTextContent('المشاهدون · 1');
      expect(screen.getByText('مشاهد أول')).toBeTruthy();
    });

    it('⋮ deletes after confirming, then reloads its stories', async () => {
      (storiesService.remove as jest.Mock).mockResolvedValue(undefined);
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-options'));
      });
      // Its own story: highlight and delete, never report or block
      expect(screen.getByTestId('story-menu-add-highlight')).toBeTruthy();
      expect(screen.queryByTestId('story-menu-report')).toBeNull();
      expect(screen.queryByText('احتيال أو نصب')).toBeNull();
      await act(() => {
        fireEvent.press(screen.getByTestId('story-menu-delete'));
      });
      await act(() => {
        fireEvent.press(screen.getByText('حذف'));
      });
      await waitFor(() => expect(storiesService.remove).toHaveBeenCalledWith('m1'));
      expect(mockState.mine.refetch).toHaveBeenCalled();
    });

    // Owner: a trash on its own story, no ⋮ needed
    it('the trash deletes after confirming, then reloads its stories', async () => {
      (storiesService.remove as jest.Mock).mockResolvedValue(undefined);
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-delete'));
      });
      await act(() => {
        fireEvent.press(screen.getByText('حذف'));
      });
      await waitFor(() => expect(storiesService.remove).toHaveBeenCalledWith('m1'));
      expect(mockState.mine.refetch).toHaveBeenCalled();
    });

    it('its own views are never recorded', async () => {
      mockState.mine.data = { stories: [{ ...story('m3', { viewed: false }), viewCount: 0 }] };
      const screen = await render(<StoryViewer authorId="co-me" source="mine" />);
      await loadImage(screen);
      await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS + 2000));
      expect(mockMarkViewed).not.toHaveBeenCalled();
      expect(storiesService.recordViews).not.toHaveBeenCalled();
    });

    it('no stories left closes the viewer', async () => {
      mockState.mine.data = { stories: [] };
      await render(<StoryViewer authorId="co-me" source="mine" />);
      expect(mockRouter.back).toHaveBeenCalled();
    });
  });
});
