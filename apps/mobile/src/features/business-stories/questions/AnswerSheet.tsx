import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import type { AnswerMode, InboxQuestion } from '@/shared/api/storyQuestions.service';

import { ANSWER_MAX, QUESTIONS_TEXT } from './strings';
import TextBox from './TextBox';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

interface Props {
  question: InboxQuestion | null;
  busy: boolean;
  onAnswer: (mode: AnswerMode, answer: string, done: () => void) => void;
  onHide: (done: () => void) => void;
  onDismiss: () => void;
}

function ModeRow({
  testID,
  title,
  hint,
  on,
  disabled,
  onPress,
}: {
  testID: string;
  title: string;
  hint: string;
  on: boolean;
  disabled?: boolean;
  onPress: () => void;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      onPress={onPress}
      disabled={disabled}
      accessibilityRole="radio"
      accessibilityState={{ selected: on, disabled: !!disabled }}
      className="flex-row items-center gap-3 rounded-xl border px-3 py-2.5"
      style={{ borderColor: on ? GOLD : '#ECECEC', opacity: disabled ? 0.5 : 1 }}
    >
      <View
        className="size-5 items-center justify-center rounded-full border-2"
        style={{ borderColor: on ? GOLD : '#CBD5E1' }}
      >
        {on && <View className="size-2.5 rounded-full" style={{ backgroundColor: GOLD }} />}
      </View>
      <View className="flex-1">
        <Text
          className="text-left font-cairo-semibold text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {title}
        </Text>
        <Text
          className="text-left font-cairo text-[12px] text-[#6B6A6A]"
          style={{ writingDirection: 'rtl' }}
        >
          {hint}
        </Text>
      </View>
    </TouchableOpacity>
  );
}

/**
 * Business Stories C3: answering one question, in the chat (only the
 * asker sees it) or publicly on the story (without the asker), or hiding
 * it. Publicly only while the story is live.
 */
const AnswerSheet = forwardRef<BottomSheetModal, Props>(
  ({ question, busy, onAnswer, onHide, onDismiss }, ref) => {
    const [answer, setAnswer] = useState('');
    const [mode, setMode] = useState<AnswerMode>('PRIVATE');
    const close = () => {
      if (ref && 'current' in ref) ref.current?.dismiss();
    };
    const canPublic = !!question?.canAnswerPublicly;
    return (
      <ClientSheet
        ref={ref}
        testID="answer-sheet"
        title={QUESTIONS_TEXT.answerTitle}
        onDismiss={() => {
          setAnswer('');
          setMode('PRIVATE');
          onDismiss();
        }}
      >
        {question && (
          <View className="gap-3 pt-2">
            <View className="gap-1 rounded-xl bg-[#F8F8F8] p-3">
              <Text
                className="text-left font-cairo-medium text-[12px] text-[#6B6A6A]"
                style={{ writingDirection: 'rtl' }}
              >
                {question.asker.name}
              </Text>
              <Text
                className="text-left font-cairo-semibold text-[14px] text-[#111111]"
                style={{ writingDirection: 'rtl' }}
              >
                {question.body}
              </Text>
            </View>
            {question.canAnswer ? (
              <>
                <ModeRow
                  testID="answer-private"
                  title={QUESTIONS_TEXT.privately}
                  hint={QUESTIONS_TEXT.privatelyHint}
                  on={mode === 'PRIVATE'}
                  onPress={() => setMode('PRIVATE')}
                />
                <ModeRow
                  testID="answer-public"
                  title={QUESTIONS_TEXT.publicly}
                  hint={canPublic ? QUESTIONS_TEXT.publiclyHint : QUESTIONS_TEXT.publicEnded}
                  on={mode === 'PUBLIC'}
                  disabled={!canPublic}
                  onPress={() => setMode('PUBLIC')}
                />
                {/* Last, right above the keyboard, with send */}
                <TextBox
                  value={answer}
                  onChangeText={setAnswer}
                  placeholder={QUESTIONS_TEXT.answerPlaceholder}
                  maxLength={ANSWER_MAX}
                  testID="answer-body"
                />
                <View className="flex-row">
                  <SheetButton
                    testID="answer-send"
                    label={QUESTIONS_TEXT.sendAnswer}
                    disabled={!answer.trim()}
                    loading={busy}
                    onPress={() => onAnswer(mode, answer.trim(), close)}
                  />
                </View>
              </>
            ) : (
              question.state === 'PENDING' && (
                <Text
                  testID="answer-too-late"
                  className="text-left font-cairo text-[13px] text-[#6B6A6A]"
                  style={{ writingDirection: 'rtl' }}
                >
                  {QUESTIONS_TEXT.tooLate}
                </Text>
              )
            )}
            {question.state !== 'HIDDEN' && (
              <TouchableOpacity
                testID="answer-hide"
                onPress={() => onHide(close)}
                disabled={busy}
                className="items-center py-2"
              >
                <Text className="font-cairo-semibold text-[14px]" style={{ color: NAVY }}>
                  {QUESTIONS_TEXT.hide}
                </Text>
              </TouchableOpacity>
            )}
          </View>
        )}
      </ClientSheet>
    );
  },
);

AnswerSheet.displayName = 'AnswerSheet';

export default AnswerSheet;
