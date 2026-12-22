import { useLocalSearchParams, useRouter } from 'expo-router';
import { type ReactNode, useEffect, useState } from 'react';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TextInput,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import type {
  ClientPreference,
  ClientPreferencePayload,
} from '@/shared/api/preferences.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { GOVERNORATES } from '@/shared/utils/data/locations';
import { categoryOptionsFor, PROPERTY_CATEGORIES } from '@/shared/utils/data/propertyCategories';
import { latinDigits } from '@/shared/utils/latinDigits';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

import ChoiceChips from './ChoiceChips';
import { PREFS_TEXT } from './strings';
import { INTENT_LABELS } from './summary';
import { useClientPreferences, useSavePreferences } from './usePreferences';

type Intent = NonNullable<ClientPreference['intent']>;
const INTENTS = (Object.keys(INTENT_LABELS) as Intent[]).map((id) => ({
  id,
  label: INTENT_LABELS[id],
}));
// Today's categories, as the API names them
const CATEGORIES = categoryOptionsFor('sell').map((c) => ({ id: c.apiValue, label: c.label }));

const toText = (n: number | null | undefined) => (n ? String(n) : '');
// Arabic digits (٥٠٠) typed on an Arabic keyboard count too
const toNumber = (s: string) => {
  const n = Number(latinDigits(s).replace(/[^\d.]/g, ''));
  return s.trim() && Number.isFinite(n) && n > 0 ? n : null;
};
const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];

function Field({ label, children }: { label: string; children: ReactNode }) {
  return (
    <View className="gap-2">
      <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
        {label}
      </Text>
      {children}
    </View>
  );
}

const INPUT =
  'h-11 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]';

/**
 * Business Stories D1: «تفضيلات العميل», what the business notes one of its
 * clients wants (every field optional). Only this business sees it.
 */
export default function ClientPreferenceFormScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { data, isLoading, isError } = useClientPreferences(id);
  const { save, clear } = useSavePreferences(id);

  const [intent, setIntent] = useState<Intent | null>(null);
  const [categories, setCategories] = useState<string[]>([]);
  const [governorateIds, setGovernorateIds] = useState<string[]>([]);
  const [budgetMin, setBudgetMin] = useState('');
  const [budgetMax, setBudgetMax] = useState('');
  const [bedsMin, setBedsMin] = useState('');
  const [notes, setNotes] = useState('');
  const [areaIds, setAreaIds] = useState<string[]>([]);
  const [loaded, setLoaded] = useState(false);

  // Fill in once with what was saved before
  useEffect(() => {
    if (loaded || !data) return;
    const p = data.recorded;
    if (p) {
      setIntent(p.intent);
      setCategories(p.categories);
      setGovernorateIds(p.governorateIds);
      setAreaIds(p.areaIds);
      setBudgetMin(toText(p.budgetMin));
      setBudgetMax(toText(p.budgetMax));
      setBedsMin(toText(p.bedsMin));
      setNotes(p.notes ?? '');
    }
    setLoaded(true);
  }, [data, loaded]);

  // A category saved before that new ads no longer offer stays choosable
  const categoryOptions = [
    ...CATEGORIES,
    ...categories
      .filter((c) => !CATEGORIES.some((o) => o.id === c))
      .map((c) => ({
        id: c,
        label: PROPERTY_CATEGORIES.find((o) => o.apiValue === c)?.label ?? c,
      })),
  ];

  const onSave = async () => {
    const payload: ClientPreferencePayload = {
      intent,
      categories,
      governorateIds,
      areaIds,
      budgetMin: toNumber(budgetMin),
      budgetMax: toNumber(budgetMax),
      bedsMin: toNumber(bedsMin),
      notes: notes.trim() || null,
    };
    if (payload.budgetMin && payload.budgetMax && payload.budgetMin > payload.budgetMax) {
      showAlert(t('common.notice'), PREFS_TEXT.budgetOrder);
      return;
    }
    await save.mutateAsync(payload).then(
      () => router.back(),
      () => undefined,
    );
  };

  const onClear = () =>
    showAlert(PREFS_TEXT.clear, PREFS_TEXT.clearConfirm, [
      { text: t('bstories.scheduling.keep'), style: 'cancel' },
      {
        text: t('bstories.clear'),
        style: 'destructive',
        onPress: () =>
          void clear.mutateAsync().then(
            () => router.back(),
            () => undefined,
          ),
      },
    ]);

  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader title={PREFS_TEXT.formTitle} onBack={() => router.back()} />
      {isError ? (
        <Text
          testID="prefs-load-failed"
          style={TEXT_DIR}
          className="mt-10 px-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
        >
          {PREFS_TEXT.loadFailedClient}
        </Text>
      ) : isLoading || !loaded ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : (
        <KeyboardAvoidingView
          className="flex-1"
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 130, gap: 20 }}
          >
            <Field label={PREFS_TEXT.intent}>
              <ChoiceChips
                testID="prefs-intent"
                options={[{ id: 'ANY', label: PREFS_TEXT.anyIntent }, ...INTENTS]}
                selected={[intent ?? 'ANY']}
                onToggle={(v) => setIntent(v === 'ANY' ? null : (v as Intent))}
              />
            </Field>
            <Field label={PREFS_TEXT.categories}>
              <ChoiceChips
                testID="prefs-category"
                options={categoryOptions}
                selected={categories}
                onToggle={(v) => setCategories((l) => toggle(l, v))}
              />
            </Field>
            <Field label={PREFS_TEXT.governorates}>
              <ChoiceChips
                testID="prefs-governorate"
                options={GOVERNORATES}
                selected={governorateIds}
                onToggle={(v) => setGovernorateIds((l) => toggle(l, v))}
              />
            </Field>
            <Field label={PREFS_TEXT.budget}>
              <View className="flex-row gap-2">
                <TextInput
                  testID="prefs-budget-min"
                  className={`flex-1 ${INPUT}`}
                  style={{ textAlign: INPUT_ALIGN }}
                  placeholder={PREFS_TEXT.budgetMin}
                  placeholderTextColor="#9A9A9A"
                  keyboardType="numeric"
                  value={budgetMin}
                  onChangeText={setBudgetMin}
                />
                <TextInput
                  testID="prefs-budget-max"
                  className={`flex-1 ${INPUT}`}
                  style={{ textAlign: INPUT_ALIGN }}
                  placeholder={PREFS_TEXT.budgetMax}
                  placeholderTextColor="#9A9A9A"
                  keyboardType="numeric"
                  value={budgetMax}
                  onChangeText={setBudgetMax}
                />
              </View>
            </Field>
            <Field label={PREFS_TEXT.bedsMin}>
              <TextInput
                testID="prefs-beds"
                className={INPUT}
                style={{ textAlign: INPUT_ALIGN }}
                keyboardType="number-pad"
                maxLength={2}
                value={bedsMin}
                onChangeText={setBedsMin}
              />
            </Field>
            <Field label={PREFS_TEXT.notes}>
              <TextInput
                testID="prefs-notes"
                className="min-h-[88px] rounded-md border border-[#ECECEC] bg-white p-3 font-cairo text-[14px] text-[#111111]"
                style={{ textAlign: INPUT_ALIGN, textAlignVertical: 'top' }}
                placeholder={PREFS_TEXT.notesHint}
                placeholderTextColor="#9A9A9A"
                multiline
                maxLength={300}
                value={notes}
                onChangeText={setNotes}
              />
            </Field>
          </ScrollView>
        </KeyboardAvoidingView>
      )}
      <BottomBar>
        <SheetButton
          testID="prefs-save"
          label={PREFS_TEXT.save}
          loading={save.isPending}
          disabled={!loaded || save.isPending || clear.isPending}
          onPress={() => void onSave()}
        />
        {data?.recorded && (
          <SheetButton
            testID="prefs-clear"
            label={PREFS_TEXT.clear}
            variant="danger"
            disabled={save.isPending || clear.isPending}
            onPress={onClear}
          />
        )}
      </BottomBar>
    </SafeAreaView>
  );
}
