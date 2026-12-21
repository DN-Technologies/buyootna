import {
  BottomSheetBackdrop,
  type BottomSheetBackdropProps,
  BottomSheetModal,
  BottomSheetTextInput,
  BottomSheetView,
} from '@gorhom/bottom-sheet';
import { forwardRef, useCallback, useState } from 'react';
import { ActivityIndicator, Switch, Text, TouchableOpacity, View } from 'react-native';

import type { DetailsTopic } from '@/shared/api/storyInterest.service';
import { INPUT_DIR } from '@/shared/utils/rtlText';

import { DETAILS_NOTE_MAX, DETAILS_TEXT, DETAILS_TOPICS } from './strings';

const NAVY = '#15304D';
const GOLD = '#C5A36D';

export interface DetailsRequest {
  topics: DetailsTopic[];
  note?: string;
  sharePhone: boolean;
}

interface Props {
  // The profile asking, as the business will see it (read only)
  name: string;
  phone: string | null;
  sending: boolean;
  onSend: (request: DetailsRequest) => void;
  onDismiss: () => void;
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <View className="flex-row items-center justify-between py-1.5">
      <Text className="font-cairo text-[13px] text-[#6B6A6A]">{label}</Text>
      <Text className="font-cairo-semibold text-[14px] text-[#111111]">{value}</Text>
    </View>
  );
}

/**
 * Business Stories C2 «اطلب تفاصيل»: what the customer wants to know about
 * the story's listing. The name and number are the profile's own (read
 * only: nothing to retype); the number goes only if «إظهار رقمي للشركة»
 * stays on. The request arrives in the chat with the business.
 */
const DetailsRequestSheet = forwardRef<BottomSheetModal, Props>(
  ({ name, phone, sending, onSend, onDismiss }, ref) => {
    const [topics, setTopics] = useState<DetailsTopic[]>([]);
    const [note, setNote] = useState('');
    const [sharePhone, setSharePhone] = useState(true);
    const renderBackdrop = useCallback(
      (props: BottomSheetBackdropProps) => (
        <BottomSheetBackdrop {...props} disappearsOnIndex={-1} appearsOnIndex={0} opacity={0.5} />
      ),
      [],
    );
    const toggle = (t: DetailsTopic) =>
      setTopics((prev) => (prev.includes(t) ? prev.filter((x) => x !== t) : [...prev, t]));
    const reset = () => {
      setTopics([]);
      setNote('');
      setSharePhone(true);
      onDismiss();
    };

    return (
      <BottomSheetModal
        ref={ref}
        backdropComponent={renderBackdrop}
        keyboardBehavior="interactive"
        keyboardBlurBehavior="restore"
        android_keyboardInputMode="adjustResize"
        onDismiss={reset}
      >
        <BottomSheetView testID="details-sheet" className="px-4 pb-8">
          <Text className="text-left font-cairo-semibold text-[18px] text-[#111111]">
            {DETAILS_TEXT.title}
          </Text>
          <Text className="mb-2 text-left font-cairo text-[12px] text-[#6B6A6A]">
            {DETAILS_TEXT.hint}
          </Text>

          <View className="rounded-2xl bg-[#F8FAFC] px-3 py-1">
            <Row label={DETAILS_TEXT.name} value={name} />
            <Row label={DETAILS_TEXT.phone} value={phone ?? DETAILS_TEXT.noPhone} />
            {phone && (
              <View className="flex-row items-center justify-between py-1">
                <Text className="font-cairo text-[13px] text-[#111111]">
                  {DETAILS_TEXT.sharePhone}
                </Text>
                <Switch
                  testID="details-share-phone"
                  value={sharePhone}
                  onValueChange={setSharePhone}
                  trackColor={{ true: GOLD, false: '#CBD5E1' }}
                />
              </View>
            )}
          </View>

          <Text className="mt-3 text-left font-cairo-semibold text-[14px] text-[#111111]">
            {DETAILS_TEXT.wants}
          </Text>
          <View className="mt-2 flex-row flex-wrap gap-2">
            {DETAILS_TOPICS.map((t) => {
              const on = topics.includes(t);
              return (
                <TouchableOpacity
                  key={t}
                  testID={`details-topic-${t}`}
                  onPress={() => toggle(t)}
                  accessibilityRole="checkbox"
                  accessibilityState={{ checked: on }}
                  className="rounded-full px-4 py-2"
                  style={{
                    borderWidth: 1,
                    borderColor: on ? GOLD : '#CBD5E1',
                    backgroundColor: on ? '#FAF2DB' : '#FFFFFF',
                  }}
                >
                  <Text className="font-cairo-semibold text-[13px]" style={{ color: on ? '#8A6A2F' : NAVY }}>
                    {DETAILS_TEXT.topics[t]}
                  </Text>
                </TouchableOpacity>
              );
            })}
          </View>

          <Text className="mt-3 text-left font-cairo-semibold text-[14px] text-[#111111]">
            {DETAILS_TEXT.note}
          </Text>
          <BottomSheetTextInput
            testID="details-note"
            value={note}
            onChangeText={setNote}
            maxLength={DETAILS_NOTE_MAX}
            placeholder={DETAILS_TEXT.notePlaceholder}
            placeholderTextColor="#A6A6A6"
            multiline
            style={{
              marginTop: 8,
              minHeight: 72,
              borderRadius: 16,
              borderWidth: 1,
              borderColor: '#E2E8F0',
              paddingHorizontal: 12,
              paddingVertical: 10,
              fontFamily: 'Cairo_400Regular',
              fontSize: 14,
              ...INPUT_DIR,
              textAlignVertical: 'top',
            }}
          />

          <TouchableOpacity
            testID="details-send"
            disabled={topics.length === 0 || sending}
            onPress={() =>
              onSend({
                topics,
                ...(note.trim() ? { note: note.trim() } : {}),
                sharePhone: !!phone && sharePhone,
              })
            }
            accessibilityState={{ disabled: topics.length === 0 || sending }}
            className={`mt-4 h-12 items-center justify-center rounded-3xl ${
              topics.length === 0 || sending ? 'bg-[#A6A6A6]' : 'bg-[#15304D]'
            }`}
          >
            {sending ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text className="font-cairo-semibold text-[14px] text-white">{DETAILS_TEXT.send}</Text>
            )}
          </TouchableOpacity>
        </BottomSheetView>
      </BottomSheetModal>
    );
  },
);
DetailsRequestSheet.displayName = 'DetailsRequestSheet';
export default DetailsRequestSheet;
