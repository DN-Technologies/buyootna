import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { forwardRef, useEffect, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';

import { LEAD_STATUS_LABEL, LEAD_TABS } from '@/features/business-stories/leads/strings';
import ChoiceChips from '@/features/business-stories/preferences/ChoiceChips';
import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import { STATUS_BADGE, STATUS_ORDER } from '@/features/company-clients/constants';
import { useClientLists } from '@/features/company-clients/lists/useClientLists';
import type { SegmentCondition, SegmentField } from '@/shared/api/segments.service';
import { t } from '@/shared/i18n';
import { GOVERNORATES } from '@/shared/utils/data/locations';
import { categoryOptionsFor } from '@/shared/utils/data/propertyCategories';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { ENGAGED_LABEL, FIELD_LABEL, FIELD_ORDER, INTENT_LABEL, SEGMENTS_TEXT } from './strings';

const CATEGORIES = categoryOptionsFor('sell').map((c) => ({ id: c.apiValue, label: c.label }));
const INTENTS = (Object.keys(INTENT_LABEL) as (keyof typeof INTENT_LABEL)[]).map((id) => ({
  id,
  label: INTENT_LABEL[id],
}));
const ENGAGED = ([7, 30, 90] as const).map((d) => ({ id: String(d), label: ENGAGED_LABEL[d] }));
const STATUSES = STATUS_ORDER.map((s) => ({ id: s, label: STATUS_BADGE[s].label }));
const LEAD_STAGES = LEAD_TABS.filter((t) => t !== 'ALL').map((s) => ({
  id: s,
  label: LEAD_STATUS_LABEL[s],
}));

const toggle = (list: string[], id: string) =>
  list.includes(id) ? list.filter((x) => x !== id) : [...list, id];
const num = (s: string) => (s.trim() && Number.isFinite(Number(s)) ? Number(s) : null);

/** The values being edited, whatever the field. */
interface Draft {
  values: string[];
  min: string;
  max: string;
}
const EMPTY: Draft = { values: [], min: '', max: '' };

function draftOf(c: SegmentCondition | null): Draft {
  if (!c) return EMPTY;
  switch (c.field) {
    case 'intent':
      return { ...EMPTY, values: [c.value] };
    case 'engaged':
      return { ...EMPTY, values: [String(c.days)] };
    case 'list':
      return { ...EMPTY, values: c.listIds };
    case 'budget':
    case 'rooms':
      return { values: [], min: c.min === null ? '' : String(c.min), max: c.max === null ? '' : String(c.max) };
    default:
      return { ...EMPTY, values: c.values };
  }
}

/** The condition the draft makes, or null while it isn't one yet. */
export function conditionOf(field: SegmentField, d: Draft): SegmentCondition | null {
  switch (field) {
    case 'intent':
      return d.values[0] ? { field, value: d.values[0] as 'SALE' } : null;
    case 'engaged':
      return d.values[0] ? { field, days: Number(d.values[0]) as 7 } : null;
    case 'list':
      return d.values.length ? { field, listIds: d.values } : null;
    case 'budget':
    case 'rooms': {
      const min = num(d.min);
      const max = num(d.max);
      if (min === null && max === null) return null;
      if (min !== null && max !== null && min > max) return null;
      return { field, min, max };
    }
    case 'status':
      return d.values.length ? { field, values: d.values as 'ACTIVE'[] } : null;
    default:
      return d.values.length ? { field, values: d.values } : null;
  }
}

interface Props {
  // The condition being changed; null adds one
  editing: SegmentCondition | null;
  open: boolean;
  onApply: (condition: SegmentCondition) => void;
  onDismiss: () => void;
}

/**
 * Business Stories A2: one condition of a segment. New: pick the field,
 * then its values; existing: straight to its values. Nothing changes until
 * «تم».
 */
const ConditionSheet = forwardRef<BottomSheetModal, Props>(({ editing, open, onApply, onDismiss }, ref) => {
  const [field, setField] = useState<SegmentField | null>(editing?.field ?? null);
  const [draft, setDraft] = useState<Draft>(draftOf(editing));
  const lists = useClientLists(undefined, open && field === 'list');

  // Each opening starts from what it was given
  useEffect(() => {
    if (!open) return;
    setField(editing?.field ?? null);
    setDraft(draftOf(editing));
  }, [open, editing]);

  const condition = field ? conditionOf(field, draft) : null;
  const pickOne = (id: string) => setDraft((d) => ({ ...d, values: [id] }));
  const pickMany = (id: string) => setDraft((d) => ({ ...d, values: toggle(d.values, id) }));

  const values = () => {
    switch (field) {
      case 'intent':
        return <ChoiceChips testID="cond-intent" options={INTENTS} selected={draft.values} onToggle={pickOne} />;
      case 'category':
        return <ChoiceChips testID="cond-category" options={CATEGORIES} selected={draft.values} onToggle={pickMany} />;
      case 'governorate':
        return <ChoiceChips testID="cond-governorate" options={GOVERNORATES} selected={draft.values} onToggle={pickMany} />;
      case 'status':
        return <ChoiceChips testID="cond-status" options={STATUSES} selected={draft.values} onToggle={pickMany} />;
      case 'engaged':
        return <ChoiceChips testID="cond-engaged" options={ENGAGED} selected={draft.values} onToggle={pickOne} />;
      case 'leadStatus':
        return <ChoiceChips testID="cond-lead" options={LEAD_STAGES} selected={draft.values} onToggle={pickMany} />;
      case 'list':
        return lists.lists.length ? (
          <ChoiceChips
            testID="cond-list"
            options={lists.lists.map((l) => ({ id: l.id, label: l.name }))}
            selected={draft.values}
            onToggle={pickMany}
          />
        ) : (
          <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
            {t('bstories.audience.noLists')}
          </Text>
        );
      case 'budget':
      case 'rooms':
        return (
          <View className="flex-row gap-2">
            <View className="flex-1">
              <SheetField
                testID="cond-min"
                label={SEGMENTS_TEXT.from}
                required={false}
                value={draft.min}
                onChangeText={(t) => setDraft((d) => ({ ...d, min: t.replace(/[^\d]/g, '') }))}
                placeholder="—"
                keyboardType="number-pad"
              />
            </View>
            <View className="flex-1">
              <SheetField
                testID="cond-max"
                label={SEGMENTS_TEXT.to}
                required={false}
                value={draft.max}
                onChangeText={(t) => setDraft((d) => ({ ...d, max: t.replace(/[^\d]/g, '') }))}
                placeholder="—"
                keyboardType="number-pad"
              />
            </View>
          </View>
        );
      default:
        return null;
    }
  };

  return (
    <ClientSheet
      ref={ref}
      testID="condition-sheet"
      title={field ? FIELD_LABEL[field] : SEGMENTS_TEXT.pickField}
      stackBehavior="push"
      onDismiss={onDismiss}
    >
      {!field ? (
        <ScrollView style={{ maxHeight: 420 }}>
          {FIELD_ORDER.map((f) => (
            <TouchableOpacity
              key={f}
              testID={`cond-field-${f}`}
              activeOpacity={0.7}
              onPress={() => {
                setField(f);
                setDraft(EMPTY);
              }}
              className="border-b border-[#F1F1F1] py-3.5"
            >
              <Text style={TEXT_DIR} className="font-cairo-semibold text-[15px] text-[#111111]">
                {FIELD_LABEL[f]}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      ) : (
        <View className="gap-4 pt-2">
          <ScrollView style={{ maxHeight: 360 }} keyboardShouldPersistTaps="handled">
            {values()}
          </ScrollView>
          <View className="flex-row">
            <SheetButton
              testID="cond-apply"
              label={SEGMENTS_TEXT.apply}
              disabled={!condition}
              onPress={() => condition && onApply(condition)}
            />
          </View>
        </View>
      )}
    </ClientSheet>
  );
});
ConditionSheet.displayName = 'ConditionSheet';
export default ConditionSheet;
