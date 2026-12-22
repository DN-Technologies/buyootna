import { Image } from 'expo-image';
import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { StyleSheet } from 'react-native';

import { storyPosterSource, storyVideoSource } from '../storyCache';
import { storyFit } from '../storyFrame';
import { takePreloadedStoryVideo } from '../storyVideoPreload';

interface StoryVideoProps {
  storyId: string;
  url: string;
  posterUrl: string | null;
  // Follows the story's clock: plays while it runs, pauses otherwise
  playing: boolean;
  // Bumped when the same story starts over
  restartKey: number;
  // Business Stories B4: a jump to a tour's room (a new key each time)
  seek?: { ms: number; key: number } | null;
  onReady: () => void;
  // Waiting for the network: the clock stops until it is ready again
  onWaiting: () => void;
  onError: () => void;
}

/**
 * One video story. The player streams the signed link without caching it
 * (expo-video only caches when asked to), shows the poster until the first
 * frame, and is released on unmount, so nothing keeps playing or sounding
 * after the story or the viewer is left.
 */
export default function StoryVideo({
  storyId,
  url,
  posterUrl,
  playing,
  restartKey,
  seek,
  onReady,
  onWaiting,
  onError,
}: StoryVideoProps) {
  // Buffered while the story before it played (storyVideoPreload), else
  // loaded now; cached by the player for the story's 24 hours
  const [preloaded] = useState(() => takePreloadedStoryVideo(storyId));
  const own = useVideoPlayer(preloaded ? null : storyVideoSource(url), (p) => {
    p.loop = false;
  });
  const player = preloaded ?? own;
  useEffect(
    () => () => {
      // The preloaded one isn't released by useVideoPlayer
      try {
        preloaded?.release();
      } catch {
        // Already released
      }
    },
    [preloaded],
  );
  const [ready, setReady] = useState(false);
  // A 9:16 video fills the screen. Its upright size comes from the poster
  // (iOS can report the track's size before rotation); the track is the
  // fallback for a video without one
  const [fit, setFit] = useState<'cover' | 'contain'>('contain');
  const fitFromPoster = useRef(false);
  const callbacks = useRef({ onReady, onWaiting, onError });
  callbacks.current = { onReady, onWaiting, onError };

  useEffect(() => {
    const sub = player.addListener('statusChange', ({ status }) => {
      if (status === 'readyToPlay') {
        setReady(true);
        callbacks.current.onReady();
      } else if (status === 'loading') {
        callbacks.current.onWaiting();
      } else if (status === 'error') {
        callbacks.current.onError();
      }
    });
    if (player.status === 'readyToPlay') {
      setReady(true);
      callbacks.current.onReady();
    }
    const track = player.addListener('videoTrackChange', ({ videoTrack }) => {
      if (!fitFromPoster.current && videoTrack) {
        setFit(storyFit(videoTrack.size.width, videoTrack.size.height));
      }
    });
    return () => {
      sub.remove();
      track.remove();
    };
  }, [player]);

  useEffect(() => {
    try {
      if (playing) player.play();
      else player.pause();
    } catch {
      // Released while the story closes
    }
  }, [player, playing]);

  const firstRestart = useRef(restartKey);
  useEffect(() => {
    if (restartKey === firstRestart.current) return;
    try {
      player.currentTime = 0;
    } catch {
      // Released while the story closes
    }
  }, [player, restartKey]);

  const seekKey = seek?.key ?? 0;
  const firstSeek = useRef(seekKey);
  useEffect(() => {
    if (!seek || seekKey === firstSeek.current) return;
    try {
      player.currentTime = seek.ms / 1000;
    } catch {
      // Released while the story closes
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only a new jump
  }, [player, seekKey]);

  return (
    <>
      <VideoView
        testID="story-video"
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit={fit}
        nativeControls={false}
        allowsPictureInPicture={false}
      />
      {posterUrl && !ready && (
        <Image
          testID="story-video-poster"
          source={storyPosterSource(storyId, posterUrl)}
          // Kept for the story's 24 hours, like its video
          cachePolicy="memory-disk"
          contentFit={fit}
          style={StyleSheet.absoluteFill}
          onLoad={(e) => {
            fitFromPoster.current = true;
            setFit(storyFit(e.source.width, e.source.height));
          }}
        />
      )}
    </>
  );
}
