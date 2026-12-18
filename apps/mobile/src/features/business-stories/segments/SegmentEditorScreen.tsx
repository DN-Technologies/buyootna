import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useEffect, useRef, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import ChoiceChips from '@/features/business-stories/preferences/ChoiceChips';
import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import { useClientLists } from '@/features/company-clients/lists/useClientLists';
import type { SegmentCondition, SegmentRules } from '@/shared/api/segments.service';
import { showAlert } from '@/shared/utils/alert';

import ConditionSheet from './ConditionSheet';
import { describeCondition } from './describe';
import { SEGMENTS_TEXT } from './strings';
import { useSegment, useSegmentCount, useSegmentMutations } from './useSegments';

const NEW = 'new';
const OPS = [
  { id: 'ALL', label: SEGMENTS_TEXT.all },
  { id: 'ANY', label: SEGMENTS_TEXT.any },
];

/**
 * Business Stories A2: make or change a segment. Its name, «كل الشروط» or
 * «أي شرط», the conditions as chips in plain Arabic (tap to change, ✕ to
 * remove), and who it reaches now, counted as the rules change.
 */
export default function SegmentEditorScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === NEW;
  const existing = useSegment(isNew ? undefined : id);
  const lists = useClientLists();
  const { save, remove } = useSegmentMutations();

  const [name, setName] = useState('');
  const [op, setOp] = useState<SegmentRules['op']>('ALL');
  const [conditions, setConditions] = useState<SegmentCondition[]>([]);
  const [loaded, setLoaded] = useState(isNew);
  const [editing, setEditing] = useState<{ index: number | null; condition: SegmentCondition | null }>({
    index: null,
    condition: null,
  });
  const [sheetOpen, setSheetOpen] = useState(false);
  const sheetRef = useRef<BottomSheetModal>(null);

  // Fill in once with the saved segment
  useEffect(() => {
    if (loaded || !existing.data) return;
    setName(existing.data.name);
    setOp(existing.data.rules?.op ?? 'ALL');
    setConditions(existing.data.rules?.conditions ?? []);
    setLoaded(true);
  }, [existing.data, loaded]);

  const rules: SegmentRules = { op, conditions };
  const count = useSegmentCount(rules);
  const listName = (listId: string) => lists.lists.find((l) => l.id === listId)?.name;

  const openSheet = (index: number | null) => {
    setEditing({ index, condition: index === null ? null : conditions[index] });
    setSheetOpen(true);
    sheetRef.current?.present();
  };
  const apply = (c: SegmentCondition) => {
    setConditions((list) =>
      editing.index === null ? [...list, c] : list.map((x, i) => (i === editing.index ? c : x)),
    );
    sheetRef.current?.dismiss();
  };

  const onSave = () => {
    if (!name.trim()) {
      showAlert('تنبيه', SEGMENTS_TEXT.nameRequired);
      return;
    }
    save.mutate(
      { id: isNew ? undefined : id, name: name.trim(), rules },
      { onSuccess: () => router.back() },
    );
  };
  const onRemove = () =>
    showAlert(SEGMENTS_TEXT.remove, SEGMENTS_TEXT.removeConfirm, [
      { text: 'تراجع', style: 'cancel' },
      {
        text: 'حذف',
        style: 'destructive',
        onPress: () => remove.mutate(id, { onSuccess: () => router.back() }),
      },
    ]);

  const reach = count.data;
  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader
        title={isNew ? SEGMENTS_TEXT.newTitle : SEGMENTS_TEXT.editTitle}
        onBack={() => router.back()}
      />
      {existing.isError ? (
        <Text
          testID="segment-load-failed"
          style={{ writingDirection: 'rtl' }}
          className="mt-10 px-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
        >
          {SEGMENTS_TEXT.loadFailed}
        </Text>
      ) : !loaded ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 18 }}
          >
            <View className="gap-2">
              <Text style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#111111]">
                {SEGMENTS_TEXT.name}
              </Text>
              <TextInput
                testID="segment-name"
                className="h-11 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]"
                style={{ textAlign: 'right' }}
                placeholder={SEGMENTS_TEXT.namePlaceholder}
                placeholderTextColor="#9A9A9A"
                maxLength={40}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View className="gap-2">
              <Text style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#111111]">
                {SEGMENTS_TEXT.match}
              </Text>
              <ChoiceChips
                testID="segment-op"
                options={OPS}
                selected={[op]}
                onToggle={(v) => setOp(v as SegmentRules['op'])}
              />
            </View>

            <View className="gap-2">
              <Text style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#111111]">
                {SEGMENTS_TEXT.conditions}
              </Text>
              {conditions.length === 0 && (
                <Text style={{ writingDirection: 'rtl' }} className="font-cairo text-[13px] text-[#6B6A6A]">
                  {SEGMENTS_TEXT.noConditions}
                </Text>
              )}
              {conditions.map((c, i) => (
                <View
                  key={`${c.field}-${i}`}
                  className="flex-row items-center gap-2 rounded-md border-[0.5px] border-[#C5A36D] bg-white px-3 py-2.5"
                >
                  <TouchableOpacity
                    testID={`segment-condition-${i}`}
                    activeOpacity={0.7}
                    onPress={() => openSheet(i)}
                    className="flex-1"
                  >
                    <Text style={{ writingDirection: 'rtl' }} className="font-cairo-medium text-[14px] text-[#111111]">
                      {describeCondition(c, listName)}
                    </Text>
                  </TouchableOpacity>
                  <TouchableOpacity
                    testID={`segment-condition-remove-${i}`}
                    accessibilityLabel="حذف الشرط"
                    hitSlop={8}
                    onPress={() => setConditions((list) => list.filter((_, j) => j !== i))}
                  >
                    <Feather name="x" size={18} color="#6B6A6A" />
                  </TouchableOpacity>
                </View>
              ))}
              {conditions.length < 10 && (
                <TouchableOpacity
                  testID="segment-add-condition"
                  activeOpacity={0.8}
                  onPress={() => openSheet(null)}
                  className="h-11 items-center justify-center rounded-full border border-[#15304D]"
                >
                  <Text style={{ writingDirection: 'rtl' }} className="font-cairo-semibold text-[14px] text-[#15304D]">
                    {SEGMENTS_TEXT.addCondition}
                  </Text>
                </TouchableOpacity>
              )}
            </View>

            {conditions.length > 0 && (
              <View testID="segment-reach" className="gap-1 rounded-md bg-[#F1F5F9] p-3">
                <Text style={{ writingDirection: 'rtl' }} className="font-cairo-bold text-[15px] text-[#15304D]">
                  {reach ? SEGMENTS_TEXT.count(reach.count) : '…'}
                </Text>
                {!!reach?.outsideApp && (
                  <Text style={{ writingDirection: 'rtl' }} className="font-cairo text-[12px] text-[#6B6A6A]">
                    {SEGMENTS_TEXT.outsideApp(reach.outsideApp)}
                  </Text>
                )}
                {reach?.count === 0 && (
                  <Text
                    testID="segment-zero"
                    style={{ writingDirection: 'rtl' }}
                    className="font-cairo text-[12px] text-[#8A6A2F]"
                  >
                    {SEGMENTS_TEXT.zeroWarning}
                  </Text>
                )}
              </View>
            )}
            <Text style={{ writingDirection: 'rtl' }} className="font-cairo text-[12px] leading-[18px] text-[#6B6A6A]">
              {SEGMENTS_TEXT.preferencesNote}
            </Text>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      <BottomBar>
        <SheetButton
          testID="segment-save"
          label={SEGMENTS_TEXT.save}
          loading={save.isPending}
          disabled={!loaded || conditions.length === 0 || save.isPending || remove.isPending}
          onPress={onSave}
        />
        {!isNew && (
          <SheetButton
            testID="segment-remove"
            label={SEGMENTS_TEXT.remove}
            variant="danger"
            disabled={save.isPending || remove.isPending}
            onPress={onRemove}
          />
        )}
      </BottomBar>

      <ConditionSheet
        ref={sheetRef}
        editing={editing.condition}
        open={sheetOpen}
        onApply={apply}
        onDismiss={() => setSheetOpen(false)}
      />
    </SafeAreaView>
  );
}
