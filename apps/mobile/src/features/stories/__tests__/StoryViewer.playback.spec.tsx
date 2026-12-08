import { act, fireEvent, render } from '@testing-library/react-native';
import { I18nManager } from 'react-native';

import {
  author,
  loadImage,
  mockMarkViewed,
  mockRefetch,
  mockRouter,
  mockState,
  setupStoryViewer,
  storiesService,
  story,
  STORY_IMAGE_MS,
  STORY_VIEW_AFTER_MS,
  StoryViewer,
} from './storyViewer.harness';

describe('StoryViewer: playing, timing, views, taps', () => {
  setupStoryViewer();

  it("opens at the chosen author's first unseen story", async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');
    expect(screen.getByTestId('story-author-name')).toHaveTextContent('شركة a1');
  });

  // Owner: speed, WhatsApp style — kept for the story's 24 hours under a
  // key of its own (a new signed link still finds it), then removed
  it('story media is kept on the phone for the story, under its own key', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    const image = screen.getByTestId('story-image');
    expect(image.props.cachePolicy).toBe('memory-disk');
    expect(image.props.source).toEqual(expect.objectContaining({ cacheKey: 'story:s2' }));
  });

  // As on Instagram: a story shot in the 9:16 camera fills the screen;
  // any other shape still fits inside
  it('a 9:16 photo fills the screen; a 4:3 one fits inside', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    expect(screen.getByTestId('story-image').props.contentFit).toBe('contain');

    await loadImage(screen, { width: 1080, height: 1920 });
    expect(screen.getByTestId('story-image').props.contentFit).toBe('cover');

    await loadImage(screen, { width: 1200, height: 900 });
    expect(screen.getByTestId('story-image').props.contentFit).toBe('contain');
  });

  it('moves on after 5 seconds of showing, and closes after the last story', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await loadImage(screen);
    await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS));
    expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s3');

    await loadImage(screen);
    await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS));
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('the clock waits for the photo to load', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS * 2));
    expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');
  });

  it('records a view after a second on screen, once, and marks it seen', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await loadImage(screen);
    await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS));
    expect(mockMarkViewed).toHaveBeenCalledWith('s2');
    // The queue sends after its short pause
    await act(() => jest.advanceTimersByTimeAsync(2000));
    expect(storiesService.recordViews).toHaveBeenCalledWith(['s2']);
  });

  it('a story already seen is not recorded again', async () => {
    mockState.authors = [author('a1', [story('s1', { viewed: true })])];
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await loadImage(screen);
    await act(() => jest.advanceTimersByTimeAsync(STORY_VIEW_AFTER_MS + 2000));
    expect(mockMarkViewed).not.toHaveBeenCalled();
    expect(storiesService.recordViews).not.toHaveBeenCalled();
  });

  it('holding pauses the clock; letting go resumes it', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await loadImage(screen);
    const zone = screen.getByTestId('story-tap-left');
    await act(() => {
      fireEvent(zone, 'longPress');
    });
    await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS * 2));
    expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');

    await act(() => {
      fireEvent(zone, 'pressOut');
    });
    await act(() => jest.advanceTimersByTimeAsync(STORY_IMAGE_MS));
    expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s3');
  });

  describe('taps follow the reading direction', () => {
    const original = I18nManager.isRTL;
    afterEach(() => {
      Object.defineProperty(I18nManager, 'isRTL', { value: original, configurable: true });
    });

    it('RTL: left goes forward, right goes back', async () => {
      Object.defineProperty(I18nManager, 'isRTL', { value: true, configurable: true });
      const screen = await render(<StoryViewer authorId="a1" source="feed" />);
      await act(() => {
        fireEvent.press(screen.getByTestId('story-tap-left'));
      });
      expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s3');
      await act(() => {
        fireEvent.press(screen.getByTestId('story-tap-right'));
      });
      expect(screen.getByTestId('story-caption')).toHaveTextContent('caption s2');
    });
  });

  it('closes when the active profile changes', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    mockState.identityId = 'another-profile';
    await screen.rerender(<StoryViewer authorId="a1" source="feed" />);
    expect(mockRouter.back).toHaveBeenCalled();
  });

  it('a photo that fails to load fetches fresh links once', async () => {
    const screen = await render(<StoryViewer authorId="a1" source="feed" />);
    await act(() => {
      fireEvent(screen.getByTestId('story-image'), 'error');
    });
    expect(mockRefetch).toHaveBeenCalledTimes(1);
    await act(() => {
      fireEvent(screen.getByTestId('story-image'), 'error');
    });
    expect(mockRefetch).toHaveBeenCalledTimes(1);
    expect(screen.getByText('تعذر تحميل القصة')).toBeTruthy();
  });

  it('nothing to show closes the viewer', async () => {
    mockState.authors = [];
    await render(<StoryViewer authorId="a1" source="feed" />);
    expect(mockRouter.back).toHaveBeenCalled();
  });
});
