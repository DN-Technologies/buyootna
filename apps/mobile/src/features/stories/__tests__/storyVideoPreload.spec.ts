import { createVideoPlayer } from 'expo-video';

import {
  preloadStoryVideo,
  releasePreloadedStoryVideo,
  takePreloadedStoryVideo,
} from '../storyVideoPreload';

jest.mock('expo-video', () => ({
  createVideoPlayer: jest.fn(() => ({ release: jest.fn(), muted: false, loop: true })),
}));

// The next video buffers while the current story plays
describe('storyVideoPreload', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    releasePreloadedStoryVideo();
  });

  it('buffers one video (muted), handed once to its story', () => {
    preloadStoryVideo('v2', 'https://s3/v2.mp4');
    expect(createVideoPlayer).toHaveBeenCalledWith({ uri: 'https://s3/v2.mp4', useCaching: true });
    expect(takePreloadedStoryVideo('other')).toBeNull();
    const player = takePreloadedStoryVideo('v2');
    expect(player).toEqual(expect.objectContaining({ muted: false, loop: false }));
    expect(takePreloadedStoryVideo('v2')).toBeNull();
  });

  it('a new one releases the old; the same one is not loaded twice', () => {
    preloadStoryVideo('a', 'u-a');
    preloadStoryVideo('a', 'u-a');
    expect(createVideoPlayer).toHaveBeenCalledTimes(1);
    const first = (createVideoPlayer as jest.Mock).mock.results[0].value as { release: jest.Mock };
    preloadStoryVideo('b', 'u-b');
    expect(first.release).toHaveBeenCalled();
  });
});
