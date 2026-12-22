import { act, render } from '@testing-library/react-native';
import { useVideoPlayer } from 'expo-video';

import StoryVideo from '../components/StoryVideo';

type StatusListener = (e: { status: string }) => void;
const mockPlayer = {
  play: jest.fn(),
  pause: jest.fn(),
  status: 'loading',
  currentTime: 5,
  loop: true,
  listeners: [] as StatusListener[],
  addListener: jest.fn((_event: string, fn: StatusListener) => {
    mockPlayer.listeners.push(fn);
    return { remove: () => mockPlayer.listeners.splice(mockPlayer.listeners.indexOf(fn), 1) };
  }),
};
jest.mock('expo-video', () => ({
  useVideoPlayer: jest.fn((_url: unknown, setup: (p: unknown) => void) => {
    setup(mockPlayer);
    return mockPlayer;
  }),
  createVideoPlayer: jest.fn(),
  VideoView: 'VideoView',
}));
// The next video, buffered while the one before played
let mockPreloaded: typeof mockPlayer | null = null;
jest.mock('../storyVideoPreload', () => ({
  takePreloadedStoryVideo: jest.fn(() => {
    const p = mockPreloaded;
    mockPreloaded = null;
    return p;
  }),
}));
jest.mock('expo-image', () => ({ Image: 'Image' }));

const emit = (status: string) =>
  act(() => {
    mockPlayer.listeners.forEach((fn) => fn({ status }));
  });

describe('StoryVideo', () => {
  const props = {
    storyId: 'v1',
    url: 'https://s3.test/v.mp4',
    posterUrl: 'https://s3.test/poster.jpg',
    playing: false,
    restartKey: 0,
    onReady: jest.fn(),
    onWaiting: jest.fn(),
    onError: jest.fn(),
  };

  beforeEach(() => {
    jest.clearAllMocks();
    mockPlayer.listeners = [];
    mockPlayer.status = 'loading';
    mockPlayer.currentTime = 5;
  });

  it('streams the link, cached for the story, with no controls or picture-in-picture', async () => {
    const screen = await render(<StoryVideo {...props} />);
    // Cached by the player for the story's 24 hours (then removed)
    expect(useVideoPlayer).toHaveBeenCalledWith(
      { uri: 'https://s3.test/v.mp4', useCaching: true },
      expect.any(Function),
    );
    expect(mockPlayer.loop).toBe(false);
    const view = screen.getByTestId('story-video');
    expect(view.props.nativeControls).toBe(false);
    expect(view.props.allowsPictureInPicture).toBe(false);
  });

  it('uses the player buffered ahead, and loads nothing again', async () => {
    const buffered = { ...mockPlayer, release: jest.fn() };
    mockPreloaded = buffered as typeof mockPlayer;
    const screen = await render(<StoryVideo {...props} />);
    expect(screen.getByTestId('story-video').props.player).toBe(buffered);
    // Its own player gets no source
    expect((useVideoPlayer as jest.Mock).mock.calls[0][0]).toBeNull();
    await screen.unmount();
    expect(buffered.release).toHaveBeenCalled();
  });

  it('shows the poster (kept for the story) until the video is ready', async () => {
    const screen = await render(<StoryVideo {...props} />);
    const poster = screen.getByTestId('story-video-poster');
    expect(poster.props.cachePolicy).toBe('memory-disk');
    expect(poster.props.source).toEqual(expect.objectContaining({ cacheKey: 'story-poster:v1' }));
    await emit('readyToPlay');
    expect(props.onReady).toHaveBeenCalled();
    expect(screen.queryByTestId('story-video-poster')).toBeNull();
  });

  it('a player already ready counts at once', async () => {
    mockPlayer.status = 'readyToPlay';
    await render(<StoryVideo {...props} />);
    expect(props.onReady).toHaveBeenCalled();
  });

  it('plays and pauses with the story clock', async () => {
    const screen = await render(<StoryVideo {...props} />);
    expect(mockPlayer.pause).toHaveBeenCalled();
    await screen.rerender(<StoryVideo {...props} playing />);
    expect(mockPlayer.play).toHaveBeenCalledTimes(1);
    await screen.rerender(<StoryVideo {...props} playing={false} />);
    expect(mockPlayer.pause).toHaveBeenCalledTimes(2);
  });

  it('waiting for the network and errors are reported', async () => {
    await render(<StoryVideo {...props} />);
    await emit('loading');
    expect(props.onWaiting).toHaveBeenCalled();
    await emit('error');
    expect(props.onError).toHaveBeenCalled();
  });

  it('starting the same story over goes back to the beginning', async () => {
    const screen = await render(<StoryVideo {...props} />);
    expect(mockPlayer.currentTime).toBe(5);
    await screen.rerender(<StoryVideo {...props} restartKey={1} />);
    expect(mockPlayer.currentTime).toBe(0);
  });

  it('stops listening when it goes away (the player is released with it)', async () => {
    const screen = await render(<StoryVideo {...props} />);
    // Its status, and its video track (for the fill)
    expect(mockPlayer.listeners).toHaveLength(2);
    await screen.unmount();
    expect(mockPlayer.listeners).toHaveLength(0);
  });

  // Business Stories B4: a tour's room
  it('a jump moves the video there, only when asked', async () => {
    const screen = await render(<StoryVideo {...props} seek={{ ms: 0, key: 0 }} />);
    mockPlayer.currentTime = 5;
    await screen.rerender(<StoryVideo {...props} seek={{ ms: 0, key: 0 }} />);
    expect(mockPlayer.currentTime).toBe(5);
    await screen.rerender(<StoryVideo {...props} seek={{ ms: 12_000, key: 1 }} />);
    expect(mockPlayer.currentTime).toBe(12);
  });
});
