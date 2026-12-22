import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useVideoPlayer, VideoView } from 'expo-video';
import { forwardRef, useEffect, useRef, useState } from 'react';
import {
  I18nManager,
  type LayoutChangeEvent,
  PanResponder,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import type { TrimRange } from '@/features/stories/videoEditor';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { canAddAt, formatAt, sortChapters, TOUR_MAX_LABEL, type TourChapter } from './tour';

interface Props {
  // The picked video, and its kept part (times are on the video's own clock)
  uri: string;
  trim: TrimRange;
  value: TourChapter[];
  onChange: (value: TourChapter[]) => void;
}

/**
 * Business Stories B4 «جولة فيديو»: drag along the kept part of the video
 * (its frame shows above), name the room, add it. Up to 12 stops, a second
 * apart; ✕ takes one off. Saved with «حفظ الجولة».
 */
const TourEditorSheet = forwardRef<BottomSheetModal, Props>(
  ({ uri, trim, value, onChange }, ref) => {
    const [draft, setDraft] = useState<TourChapter[]>(value);
    const [atMs, setAtMs] = useState(trim.startMs);
    const [label, setLabel] = useState('');
    const length = Math.max(1, trim.endMs - trim.startMs);
    const player = useVideoPlayer(uri, (p) => {
      p.muted = true;
      p.loop = false;
    });
    useEffect(() => {
      try {
        player.currentTime = atMs / 1000;
      } catch {
        // Released while the sheet closes
      }
    }, [player, atMs]);

    // The bar's width and where on it a finger is; time runs with the
    // reading direction (right to left in Arabic)
    const width = useRef(1);
    const fromX = (x: number) => {
      const f = Math.min(1, Math.max(0, x / width.current));
      const along = I18nManager.isRTL ? 1 - f : f;
      setAtMs(Math.round(trim.startMs + along * length));
    };
    const pan = useRef(
      PanResponder.create({
        onStartShouldSetPanResponder: () => true,
        onMoveShouldSetPanResponder: () => true,
        onPanResponderGrant: (e) => fromX(e.nativeEvent.locationX),
        onPanResponderMove: (e) => fromX(e.nativeEvent.locationX),
      }),
    ).current;
    const fraction = (atMs - trim.startMs) / length;

    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const add = () => {
      const name = label.trim();
      if (!name) return;
      const check = canAddAt(draft, atMs);
      if (check !== 'ok') {
        showAlert(
          t('common.notice'),
          check === 'tooMany' ? t('storyTour.tooMany') : t('storyTour.tooClose'),
        );
        return;
      }
      setDraft(sortChapters([...draft, { atMs, label: name }]));
      setLabel('');
    };

    return (
      <ClientSheet
        ref={ref}
        testID="tour-editor"
        title={t('storyTour.title')}
        // Unsaved edits go; it opens again on what was saved
        onDismiss={() => {
          setDraft(value);
          setLabel('');
        }}
      >
        <View className="gap-3 pt-2">
          <Text className="text-left font-cairo text-[13px] text-[#6B6A6A]" style={TEXT_DIR}>
            {t('storyTour.hint')}
          </Text>
          <View className="items-center">
            <View className="h-[180px] w-[102px] overflow-hidden rounded-lg bg-black">
              <VideoView
                testID="tour-editor-frame"
                player={player}
                style={{ flex: 1 }}
                contentFit="cover"
                nativeControls={false}
              />
            </View>
          </View>
          <View
            testID="tour-editor-scrubber"
            onLayout={(e: LayoutChangeEvent) => {
              width.current = Math.max(1, e.nativeEvent.layout.width);
            }}
            className="h-9 justify-center"
            {...pan.panHandlers}
          >
            <View className="h-[6px] rounded-full bg-[#E5E5E5]">
              <View
                className="h-[6px] rounded-full bg-[#15304D]"
                style={{ width: `${Math.round(fraction * 100)}%` }}
              />
            </View>
            {draft.map((c) => (
              <View
                key={c.atMs}
                pointerEvents="none"
                className="absolute h-3 w-[3px] rounded bg-[#C9A46A]"
                style={{ start: `${Math.round(((c.atMs - trim.startMs) / length) * 100)}%` }}
              />
            ))}
          </View>
          <Text testID="tour-editor-time" className="text-center font-cairo-bold text-[14px] text-[#15304D]">
            {formatAt(atMs - trim.startMs)}
          </Text>
          <SheetField
            testID="tour-editor-name"
            label={t('storyTour.nameLabel')}
            required={false}
            value={label}
            onChangeText={setLabel}
            placeholder={t('storyTour.namePlaceholder')}
            maxLength={TOUR_MAX_LABEL}
          />
          <SheetButton
            testID="tour-editor-add"
            label={t('storyTour.add', { at: formatAt(atMs - trim.startMs) })}
            onPress={add}
            disabled={!label.trim()}
          />
          <View className="gap-2">
            {draft.length === 0 ? (
              <Text className="text-center font-cairo text-[13px] text-[#979797]">{t('storyTour.empty')}</Text>
            ) : (
              draft.map((c) => (
                <View
                  key={c.atMs}
                  testID={`tour-editor-row-${c.atMs}`}
                  className="flex-row items-center gap-3 rounded-lg bg-[#F5F5F5] px-3 py-2"
                >
                  <Text className="font-cairo-bold text-[13px] text-[#15304D]">{formatAt(c.atMs - trim.startMs)}</Text>
                  <Text className="flex-1 text-left font-cairo-medium text-[14px] text-[#111111]" style={TEXT_DIR}>
                    {c.label}
                  </Text>
                  <TouchableOpacity
                    testID={`tour-editor-remove-${c.atMs}`}
                    accessibilityLabel={t('storyTour.removeChapter', { label: c.label })}
                    onPress={() => setDraft(draft.filter((d) => d.atMs !== c.atMs))}
                    hitSlop={8}
                  >
                    <Feather name="x" size={16} color="#6B6A6A" />
                  </TouchableOpacity>
                </View>
              ))
            )}
          </View>
          <SheetButton
            testID="tour-editor-save"
            label={t('storyTour.save')}
            onPress={() => {
              onChange(draft);
              close();
            }}
          />
        </View>
      </ClientSheet>
    );
  },
);
TourEditorSheet.displayName = 'TourEditorSheet';

export default TourEditorSheet;
