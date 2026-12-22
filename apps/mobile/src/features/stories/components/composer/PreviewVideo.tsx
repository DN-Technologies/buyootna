import { useVideoPlayer, VideoView } from 'expo-video';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { SvgXml } from 'react-native-svg';

import { t } from '@/shared/i18n';

import type { TrimRange } from '../../videoEditor';
import { playArrowXml } from './storyIconXml';

/** The chosen video, playing only its kept part, looped. */
export default function PreviewVideo({
  uri,
  trim,
  muted,
  seekTo,
}: {
  uri: string;
  trim: TrimRange;
  muted: boolean;
  seekTo: number | null;
}) {
  const player = useVideoPlayer(uri, (p) => {
    p.loop = false;
    p.timeUpdateEventInterval = 0.1;
    p.play();
  });
  const [playing, setPlaying] = useState(true);
  const range = useRef(trim);
  range.current = trim;

  useEffect(() => {
    player.muted = muted;
  }, [player, muted]);

  // Loops inside the kept part
  useEffect(() => {
    const sub = player.addListener('timeUpdate', ({ currentTime }) => {
      const { startMs, endMs } = range.current;
      if (currentTime * 1000 >= endMs || currentTime * 1000 < startMs - 250) {
        player.currentTime = startMs / 1000;
      }
    });
    const ended = player.addListener('playToEnd', () => {
      player.currentTime = range.current.startMs / 1000;
      player.play();
    });
    return () => {
      sub.remove();
      ended.remove();
    };
  }, [player]);

  // A handle moved: pause on that frame
  useEffect(() => {
    if (seekTo === null) return;
    player.pause();
    setPlaying(false);
    player.currentTime = seekTo / 1000;
  }, [player, seekTo]);

  const toggle = () => {
    if (playing) {
      player.pause();
    } else {
      player.play();
    }
    setPlaying(!playing);
  };

  return (
    <Pressable
      testID="composer-preview"
      accessibilityLabel={playing ? t('stories.video.pause') : t('stories.video.play')}
      onPress={toggle}
      style={StyleSheet.absoluteFill}
    >
      <VideoView
        player={player}
        style={StyleSheet.absoluteFill}
        contentFit="cover"
        nativeControls={false}
      />
      {!playing && (
        // Figma 9519:31497
        <View
          pointerEvents="none"
          className="absolute inset-0 items-center justify-center"
        >
          <View
            testID="composer-play"
            className="size-[64px] items-center justify-center rounded-full"
            style={{ backgroundColor: 'rgba(20,20,20,0.6)' }}
          >
            <SvgXml xml={playArrowXml} width={42.667} height={42.667} />
          </View>
        </View>
      )}
    </Pressable>
  );
}
