import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetFlatList,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { forwardRef, useCallback, useMemo, useState } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { VerifiedBadgeIcon } from '@/assets/icons/activity';
import { INTEREST_TEXT } from '@/features/business-stories/interest/strings';
import { useInterestedPeople } from '@/features/business-stories/interest/useStoryInterest';
import type { InterestedPerson } from '@/shared/api/storyInterest.service';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { formatTimeAgo } from '@/shared/utils/helpers/time';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { useStoryViewers } from '../hooks/useStoriesQueries';
import type { StoryViewerEntry } from '../types';

interface StoryViewersSheetProps {
  storyId: string | null;
  onClose?: () => void;
}

function ViewerRow({ viewer }: { viewer: Pick<StoryViewerEntry, 'name' | 'avatarUrl' | 'isVerified' | 'viewedAt'> }) {
  return (
    <View className="flex-row items-center gap-3 px-4 py-2.5">
      <View className="size-11 items-center justify-center overflow-hidden rounded-full bg-[#DEE3E8]">
        {viewer.avatarUrl ? (
          <Image
            source={{ uri: viewer.avatarUrl }}
            contentFit="cover"
            style={{ width: '100%', height: '100%' }}
          />
        ) : (
          <Text className="font-cairo-bold text-[16px] text-[#15304D]">
            {viewer.name.trim().charAt(0)}
          </Text>
        )}
      </View>
      <View className="flex-1 flex-row items-center gap-1">
        <Text
          numberOfLines={1}
          className="shrink font-cairo-semibold text-[14px] text-[#111111]"
          style={TEXT_DIR}
        >
          {viewer.name}
        </Text>
        {viewer.isVerified && <VerifiedBadgeIcon size={14} />}
      </View>
      <Text className="font-cairo-medium text-[12px] text-[#6B6A6A]">
        {formatTimeAgo(viewer.viewedAt)}
      </Text>
    </View>
  );
}

function Tab({
  testID,
  label,
  on,
  onPress,
}: {
  testID: string;
  label: string;
  on: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityState={{ selected: on }}
      className="pb-1.5"
      style={{ borderBottomWidth: 2, borderBottomColor: on ? '#C5A36D' : 'transparent' }}
    >
      <Text
        className={`font-cairo-semibold text-[16px] ${on ? 'text-[#111111]' : 'text-[#6B6A6A]'}`}
      >
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/**
 * المشاهدون: who viewed one of the author's stories, newest first. With
 * Business Stories on, a second tab «المهتمون» (C1): who tapped «مهتم».
 */
const StoryViewersSheet = forwardRef<BottomSheetModal, StoryViewersSheetProps>(
  ({ storyId, onClose }, ref) => {
    const snapPoints = useMemo(() => ['60%'], []);
    const { viewers, total, isLoading, hasNextPage, fetchNextPage } =
      useStoryViewers(storyId);
    const withInterest = useFeatureFlag('business-stories');
    const [tab, setTab] = useState<'viewers' | 'interested'>('viewers');
    const interested = useInterestedPeople(storyId, withInterest);
    const showInterested = withInterest && tab === 'interested';

    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
      ),
      [],
    );

    return (
      <BottomSheetModal
        ref={ref}
        snapPoints={snapPoints}
        enableDynamicSizing={false}
        backdropComponent={renderBackdrop}
        onDismiss={() => {
          setTab('viewers');
          onClose?.();
        }}
      >
        {withInterest ? (
          <View className="flex-row items-center gap-5 px-4 pb-2">
            <Tab
              testID="viewers-tab"
              label={INTEREST_TEXT.viewersTab(total)}
              on={!showInterested}
              onPress={() => setTab('viewers')}
            />
            <Tab
              testID="interested-tab"
              label={INTEREST_TEXT.interestedTab(interested.data?.total ?? 0)}
              on={showInterested}
              onPress={() => setTab('interested')}
            />
          </View>
        ) : (
          <View className="flex-row items-center justify-between px-4 pb-2">
            <Text testID="viewers-title" className="font-cairo-semibold text-[16px] text-[#111111]">
              {t('stories.viewers.title', { n: total })}
            </Text>
          </View>
        )}
        {showInterested ? (
          interested.isLoading ? (
            <ActivityIndicator className="mt-6" color="#15304D" />
          ) : (
            <BottomSheetFlatList
              testID="interested-list"
              data={interested.data?.people ?? []}
              keyExtractor={(p: InterestedPerson) => p.identityId}
              renderItem={({ item }: { item: InterestedPerson }) => (
                <ViewerRow
                  viewer={{ name: item.name, avatarUrl: item.avatarUrl, isVerified: false, viewedAt: item.at }}
                />
              )}
              ListEmptyComponent={
                <Text className="mt-6 text-center font-cairo-medium text-[14px] text-[#6B6A6A]">
                  {INTEREST_TEXT.noneInterested}
                </Text>
              }
            />
          )
        ) : isLoading ? (
          <ActivityIndicator className="mt-6" color="#15304D" />
        ) : (
          <BottomSheetFlatList
            data={viewers}
            keyExtractor={(v: StoryViewerEntry) => v.identityId}
            renderItem={({ item }: { item: StoryViewerEntry }) => <ViewerRow viewer={item} />}
            onEndReached={() => {
              if (hasNextPage) void fetchNextPage();
            }}
            ListEmptyComponent={
              <Text className="mt-6 text-center font-cairo-medium text-[14px] text-[#6B6A6A]">
                {t('stories.viewers.none')}
              </Text>
            }
          />
        )}
      </BottomSheetModal>
    );
  },
);

StoryViewersSheet.displayName = 'StoryViewersSheet';

export default StoryViewersSheet;
