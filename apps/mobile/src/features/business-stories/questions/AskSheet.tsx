import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useState } from 'react';
import { Text, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { QUESTION_MAX, QUESTIONS_TEXT } from './strings';
import TextBox from './TextBox';

interface Props {
  sending: boolean;
  // Sent: the sheet closes through `done`
  onSend: (body: string, done: () => void) => void;
  onDismiss: () => void;
}

/** Business Stories C3 «اسأل»: one question to the story's author. */
const AskSheet = forwardRef<BottomSheetModal, Props>(({ sending, onSend, onDismiss }, ref) => {
  const [body, setBody] = useState('');
  const close = () => {
    if (ref && 'current' in ref) ref.current?.dismiss();
  };
  return (
    <ClientSheet
      ref={ref}
      testID="ask-sheet"
      title={QUESTIONS_TEXT.askTitle}
      onDismiss={() => {
        setBody('');
        onDismiss();
      }}
    >
      <View className="gap-3 pt-2">
        <Text
          className="text-left font-cairo text-[13px] text-[#6B6A6A]"
          style={TEXT_DIR}
        >
          {QUESTIONS_TEXT.askHint}
        </Text>
        <TextBox
          value={body}
          onChangeText={setBody}
          placeholder={QUESTIONS_TEXT.askPlaceholder}
          maxLength={QUESTION_MAX}
          testID="ask-body"
        />
        <View className="flex-row">
          <SheetButton
            testID="ask-send"
            label={QUESTIONS_TEXT.send}
            disabled={!body.trim()}
            loading={sending}
            onPress={() => onSend(body.trim(), close)}
          />
        </View>
      </View>
    </ClientSheet>
  );
});

AskSheet.displayName = 'AskSheet';

export default AskSheet;
