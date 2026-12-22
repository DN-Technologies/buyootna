/* eslint-disable @typescript-eslint/no-require-imports */
import { act, fireEvent, render } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import type { ViewerStory } from '../types';
import {
  author,
  mockMarkViewed,
  mockRefetch,
  mockState,
  setupStoryViewer,
  story,
  STORY_IMAGE_MS,
  STORY_VIEW_AFTER_MS,
  StoryViewer,
} from './storyViewer.harness';

describe('StoryViewer: video stories', () => {
  setupStoryViewer();

  describe('video stories', () => {
    const clip = (id: string, over: Partial<ViewerStory> = {}) =>
      story(id, {
        mediaType: 'VIDEO',
        mediaUrl: `https://s3.test/${id}.mp4`,
        posterUrl: `https://s3.test/${id}-poster.jpg`,
        durationMs: 12_000,
        ...over,
      });
    const ready = () =>
      act(() => {
        (mockState.video?.onReady as () => void)();
      });

    beforeEach(() => {
      mockState.video = null;
      mockState.authors = [author('a1', [clip('v1'), story('s2')])];
    });

    it('plays the video with its poster, and only once it is ready', async () => {
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      expect(screen.queryByTestId('story-image')).toBeNull();
      expect(mockState.video).toMatchObject({
        url: 'https://s3.test/v1.mp4',
        posterUrl: 'https://s3.test/v1-poster.jpg',
        playing: false,
      });
      await ready();
      expect(mockState.video?.playing).toBe(true);
    });

    it('lasts as long as the video (not a photo\'s 5 s), then moves on', async () => {
      // 6 s: past a photo's 5 s, short enough to keep the frame-by-frame
      // progress animation cheap on a busy CI runner
      mockState.authors = [author('a1', [clip('v1', { durationMs: 6000 }), story('s2')])];
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await ready();
      await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS + 500));
      expect(screen.getByTestId('story-video')).toBeTruthy();
      expect(screen.queryByTestId('story-image')).toBeNull();
      await act(() => jest.advanceTimersByTimeAsync(600));
      expect(screen.queryByTestId('story-video')).toBeNull();
      expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');
    }, 30_000);

    // Business Stories B4 «جولة فيديو»
    it('a tour shows its rooms; a tap jumps the video and the clock there', async () => {
      mockState.authors = [
        author('a1', [
          clip('v1', {
            durationMs: 10_000,
            tour: {
              chapters: [
                { atMs: 0, label: 'المدخل' },
                { atMs: 8_000, label: 'السطح' },
              ],
            },
          }),
          story('s2'),
        ]),
      ];
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await ready();
      expect(screen.getByTestId('story-tour-chips')).toBeTruthy();
      await act(async () => {
        await fireEvent.press(screen.getByTestId('story-tour-chip-1'));
      });
      expect(mockState.video?.seek).toMatchObject({ ms: 8_000 });
      // 2 s were left from 8 s: the next story comes after them
      await act(() => jest.advanceTimersByTimeAsync(2_500));
      expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');
    }, 30_000);

    it('no tour, no rooms', async () => {
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await ready();
      expect(screen.queryByTestId('story-tour-chips')).toBeNull();
    });

    it('holding pauses the video with the clock', async () => {
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await ready();
      await act(() => {
        fireEvent(screen.getByTestId(`story-tap-${I18nManager.isRTL ? 'right' : 'left'}`), 'longPress');
      });
      expect(mockState.video?.playing).toBe(false);
    });

    it('waiting for the network stops the clock and the view count', async () => {
      await render(<StoryViewer authorId="a1" source="feed" />);
      await ready();
      await act(() => {
        (mockState.video?.onWaiting as () => void)();
      });
      expect(mockState.video?.playing).toBe(false);
      await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS + 2000));
      expect(mockMarkViewed).not.toHaveBeenCalled();
    });

    it('counts as viewed after a second of playing', async () => {
      await render(<StoryViewer authorId="a1" source="feed" />);
      await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS + 500));
      // Not playing yet: not seen
      expect(mockMarkViewed).not.toHaveBeenCalled();
      await ready();
      await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS));
      expect(mockMarkViewed).toHaveBeenCalledWith('v1');
    });

    it('a video error fetches fresh links, like a photo', async () => {
      await render(<StoryViewer authorId="a1" source="feed" />);
      await act(() => {
        (mockState.video?.onError as () => void)();
      });
      expect(mockRefetch).toHaveBeenCalled();
    });

    it("the next video's poster is prepared, under the key the viewer reads", async () => {
      const { Image } = require('expo-image');
      mockState.authors = [author('a1', [story('s0'), clip('v2')])];
      await render(<StoryViewer authorId="a1" source="feed" />);
      // A prefetch by link was never found again: the viewer reads by story
      expect(Image.loadAsync).toHaveBeenCalledWith({
        uri: 'https://s3.test/v2-poster.jpg',
        cacheKey: 'story-poster:v2',
      });
    });
  });
});
