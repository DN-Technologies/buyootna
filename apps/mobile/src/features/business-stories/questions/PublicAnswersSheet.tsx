import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetFlatList,
  BottomSheetModal,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useMemo } from 'react';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import type { PublicAnswer } from '@/shared/api/storyQuestions.service';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import { QUESTIONS_TEXT } from './strings';
import { usePublicAnswers } from './useStoryQuestions';

interface Props {
  // The story whose answers show; null while closed
  storyId: string | null;
  onClose: () => void;
}

function AnswerCard({ item }: { item: PublicAnswer }) {
  return (
    <View testID={`public-answer-${item.id}`} className="gap-2 rounded-2xl bg-[#F8F8F8] p-3">
      <Text
        className="text-left font-cairo-semibold text-[14px] text-[#111111]"
        style={CONTENT_TEXT}
      >
        {item.question}
      </Text>
      <Text
        className="text-left font-cairo text-[14px] leading-[22px] text-[#15304D]"
        style={CONTENT_TEXT}
      >
        {item.answer}
      </Text>
    </View>
  );
}

/**
 * Business Stories C3 «أسئلة وأجوبة»: the story's public answers. Nobody
 * who asked is shown (the API never sends it).
 */
const PublicAnswersSheet = forwardRef<BottomSheetModal, Props>(({ storyId, onClose }, ref) => {
  const snapPoints = useMemo(() => ['60%'], []);
  const answers = usePublicAnswers(storyId);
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
      onDismiss={onClose}
    >
      <Text
        testID="public-answers-title"
        className="px-4 pb-2 text-left font-cairo-semibold text-[16px] text-[#111111]"
        style={TEXT_DIR}
      >
        {QUESTIONS_TEXT.publicTitle}
      </Text>
      {answers.isLoading ? (
        <ActivityIndicator className="mt-6" color="#15304D" />
      ) : answers.isError ? (
        <View className="mt-6 items-center gap-2">
          <Text className="font-cairo-medium text-[14px] text-[#6B6A6A]">
            {QUESTIONS_TEXT.loadFailed}
          </Text>
          <TouchableOpacity testID="public-answers-retry" onPress={() => void answers.refetch()}>
            <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
              {QUESTIONS_TEXT.retry}
            </Text>
          </TouchableOpacity>
        </View>
      ) : (
        <BottomSheetFlatList
          data={answers.data ?? []}
          keyExtractor={(a: PublicAnswer) => a.id}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 24, gap: 8 }}
          renderItem={({ item }: { item: PublicAnswer }) => <AnswerCard item={item} />}
          ListEmptyComponent={
            <Text className="mt-6 text-center font-cairo-medium text-[14px] text-[#6B6A6A]">
              {QUESTIONS_TEXT.noPublic}
            </Text>
          }
        />
      )}
    </BottomSheetModal>
  );
});

PublicAnswersSheet.displayName = 'PublicAnswersSheet';

export default PublicAnswersSheet;
