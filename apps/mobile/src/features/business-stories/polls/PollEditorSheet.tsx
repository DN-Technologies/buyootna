import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { Switch, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import {
  EMPTY_POLL,
  POLL_OPTION_MAX,
  POLL_OPTIONS_MAX,
  POLL_OPTIONS_MIN,
  POLL_QUESTION_MAX,
  type PollDraft,
  readyPoll,
} from './poll';
import { POLL_TEXT } from './strings';

const GOLD = '#C5A36D';

interface Props {
  // The poll already added, or null
  value: PollDraft | null;
  onChange: (poll: PollDraft | null) => void;
}

/**
 * Business Stories B2: writing the story's poll: a question, 2–4 answers,
 * and whether voters see the results (on by default; owner, 2026-12-08:
 * the business chooses). Opens with what was added before.
 */
const PollEditorSheet = forwardRef<BottomSheetModal, Props>(({ value, onChange }, ref) => {
  const [draft, setDraft] = useState<PollDraft>(value ?? EMPTY_POLL);
  const ready = readyPoll(draft);
  const close = () => {
    if (ref && 'current' in ref) ref.current?.dismiss();
  };
  const setOption = (i: number, text: string) =>
    setDraft((d) => ({ ...d, options: d.options.map((o, j) => (j === i ? text : o)) }));

  return (
    <ClientSheet
      ref={ref}
      testID="poll-editor"
      title={POLL_TEXT.editorTitle}
      // Unsaved edits go; it opens again on what was added
      onDismiss={() => setDraft(value ?? EMPTY_POLL)}
    >
      <View className="gap-3 pt-2">
        <SheetField
          label={POLL_TEXT.question}
          value={draft.question}
          onChangeText={(question) => setDraft((d) => ({ ...d, question }))}
          placeholder={POLL_TEXT.questionPlaceholder}
          maxLength={POLL_QUESTION_MAX}
          testID="poll-question"
        />
        {draft.options.map((option, i) => (
          <SheetField
            key={i}
            label={POLL_TEXT.option(i + 1)}
            value={option}
            onChangeText={(text) => setOption(i, text)}
            placeholder={POLL_TEXT.optionPlaceholder}
            maxLength={POLL_OPTION_MAX}
            testID={`poll-option-${i}`}
            icon={
              draft.options.length > POLL_OPTIONS_MIN ? (
                <TouchableOpacity
                  testID={`poll-option-remove-${i}`}
                  accessibilityLabel={POLL_TEXT.removeOption}
                  hitSlop={8}
                  onPress={() =>
                    setDraft((d) => ({ ...d, options: d.options.filter((_, j) => j !== i) }))
                  }
                >
                  <Feather name="x" size={16} color="#6B6A6A" />
                </TouchableOpacity>
              ) : undefined
            }
          />
        ))}
        {draft.options.length < POLL_OPTIONS_MAX && (
          <TouchableOpacity
            testID="poll-add-option"
            onPress={() => setDraft((d) => ({ ...d, options: [...d.options, ''] }))}
            className="flex-row items-center gap-1 self-start py-1"
          >
            <Feather name="plus" size={16} color="#15304D" />
            <Text className="font-cairo-semibold text-[14px] text-[#15304D]">
              {POLL_TEXT.addOption}
            </Text>
          </TouchableOpacity>
        )}
        <View className="flex-row items-center justify-between py-1">
          <View className="flex-1">
            <Text
              className="text-left font-cairo-medium text-[14px] text-[#111111]"
              style={TEXT_DIR}
            >
              {POLL_TEXT.showResults}
            </Text>
            <Text
              className="text-left font-cairo text-[12px] text-[#6B6A6A]"
              style={TEXT_DIR}
            >
              {POLL_TEXT.showResultsHint}
            </Text>
          </View>
          <Switch
            testID="poll-show-results"
            value={draft.showResults}
            onValueChange={(showResults) => setDraft((d) => ({ ...d, showResults }))}
            trackColor={{ true: GOLD, false: '#CBD5E1' }}
          />
        </View>
        <View className="flex-row gap-3 pt-1">
          {value && (
            <SheetButton
              testID="poll-remove"
              variant="danger"
              label={POLL_TEXT.remove}
              onPress={() => {
                onChange(null);
                setDraft(EMPTY_POLL);
                close();
              }}
            />
          )}
          <SheetButton
            testID="poll-save"
            label={POLL_TEXT.save}
            disabled={!ready}
            onPress={() => {
              if (!ready) return;
              onChange(ready);
              close();
            }}
          />
        </View>
      </View>
    </ClientSheet>
  );
});

PollEditorSheet.displayName = 'PollEditorSheet';

export default PollEditorSheet;
