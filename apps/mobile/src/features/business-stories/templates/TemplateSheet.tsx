import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery, useQueryClient } from '@tanstack/react-query';
import { forwardRef, useEffect, useState } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';

import ClientSheet, { SheetButton } from '@/features/company-clients/components/ClientSheet';
import SheetField from '@/features/company-clients/components/SheetField';
import {
  type BuiltInTemplate,
  type StoryOverlay,
  templatesService,
} from '@/shared/api/templates.service';
import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { overlayFrom, TAG_MAX, TEMPLATE_COLORS, type TemplateListing, templateName, TITLE_MAX } from './templates';

export const TEMPLATES_KEY = 'story-templates';

interface Props {
  value: StoryOverlay | null;
  onChange: (value: StoryOverlay | null) => void;
  // The linked listing (fills the title); null: none linked
  listing: TemplateListing | null;
}

function Tile({
  label,
  style,
  selected,
  onPress,
  testID,
}: {
  label: string;
  style: StoryOverlay['style'];
  selected: boolean;
  onPress: () => void;
  testID: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      accessibilityRole="radio"
      accessibilityState={{ selected }}
      onPress={onPress}
      className={`h-16 w-[31%] items-center justify-center rounded-lg px-1 ${selected ? 'border-2 border-[#111111]' : ''}`}
      style={{ backgroundColor: TEMPLATE_COLORS[style].tag }}
    >
      <Text numberOfLines={2} className="text-center font-cairo-semibold text-[12px]" style={{ color: TEMPLATE_COLORS[style].tagText }}>
        {label}
      </Text>
    </TouchableOpacity>
  );
}

/**
 * Business Stories F4 «قالب»: the gallery (the API's built-ins and
 * «قوالبي»), the title and tag to edit, «حفظ كقالب» and «إزالة القالب». A
 * template that needs a listing asks for one first.
 */
const TemplateSheet = forwardRef<BottomSheetModal, Props>(({ value, onChange, listing }, ref) => {
  const qc = useQueryClient();
  const templates = useQuery({ queryKey: [TEMPLATES_KEY], queryFn: templatesService.list });
  const [draft, setDraft] = useState<StoryOverlay | null>(value);
  const [saveName, setSaveName] = useState('');
  const [saving, setSaving] = useState(false);
  useEffect(() => setDraft(value), [value]);
  const close = () => {
    if (ref && 'current' in ref) ref.current?.dismiss();
  };

  const pickBuiltIn = (template: BuiltInTemplate) => {
    if (template.needsListing && !listing) {
      showAlert(t('storyTemplates.needsListingTitle'), t('storyTemplates.needsListing'));
      return;
    }
    setDraft(overlayFrom(template, listing));
  };

  const save = async () => {
    if (!draft) return;
    setSaving(true);
    try {
      await templatesService.save(saveName.trim(), { ...draft, template: 'custom' });
      setSaveName('');
      await qc.invalidateQueries({ queryKey: [TEMPLATES_KEY] });
      showAlert(t('storyTemplates.saved'));
    } catch (error) {
      showAlert(t('storyTemplates.failed'), getApiErrorMessage(error, t('storyTemplates.retry')));
    } finally {
      setSaving(false);
    }
  };

  return (
    <ClientSheet ref={ref} testID="template-sheet" title={t('storyTemplates.title')} onDismiss={() => setDraft(value)}>
      <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ gap: 12, paddingTop: 8, paddingBottom: 8 }}>
        {templates.isLoading ? (
          <ActivityIndicator color="#15304D" />
        ) : (
          <>
            <View className="flex-row flex-wrap gap-2">
              {(templates.data?.builtIn ?? []).map((tpl) => (
                <Tile
                  key={tpl.key}
                  testID={`template-${tpl.key}`}
                  label={templateName(tpl)}
                  style={tpl.style}
                  selected={draft?.template === tpl.key}
                  onPress={() => pickBuiltIn(tpl)}
                />
              ))}
            </View>
            {templates.data?.mine.length ? (
              <>
                <Text style={TEXT_DIR} className="font-cairo-semibold text-[13px] text-[#111111]">
                  {t('storyTemplates.mine')}
                </Text>
                <View className="flex-row flex-wrap gap-2">
                  {templates.data.mine.map((m) => (
                    <Tile
                      key={m.id}
                      testID={`template-mine-${m.id}`}
                      label={m.name}
                      style={m.overlay.style}
                      selected={false}
                      onPress={() => setDraft(m.overlay)}
                    />
                  ))}
                </View>
              </>
            ) : null}
          </>
        )}

        {draft ? (
          <View className="gap-2">
            <SheetField
              testID="template-title"
              label={t('storyTemplates.titleLabel')}
              placeholder={t('storyTemplates.titlePlaceholder')}
              value={draft.title}
              maxLength={TITLE_MAX}
              onChangeText={(title) => setDraft({ ...draft, title })}
            />
            <SheetField
              testID="template-tag"
              label={t('storyTemplates.tagLabel')}
              placeholder={t('storyTemplates.tagPlaceholder')}
              value={draft.tag ?? ''}
              maxLength={TAG_MAX}
              onChangeText={(tag) => setDraft({ ...draft, tag })}
            />
            <SheetButton
              testID="template-done"
              label={t('storyTemplates.use')}
              disabled={!draft.title.trim()}
              onPress={() => {
                onChange({ ...draft, title: draft.title.trim(), tag: draft.tag?.trim() || undefined });
                close();
              }}
            />
            <View className="flex-row items-end gap-2">
              <View className="flex-1">
                <SheetField
                  testID="template-save-name"
                  placeholder={t('storyTemplates.saveName')}
                  value={saveName}
                  maxLength={40}
                  onChangeText={setSaveName}
                />
              </View>
              <TouchableOpacity
                testID="template-save"
                disabled={saving || !saveName.trim() || !draft.title.trim()}
                onPress={() => void save()}
                className="h-11 justify-center px-2"
              >
                <Text
                  className={`font-cairo-semibold text-[13px] ${saveName.trim() ? 'text-[#15304D]' : 'text-[#9A9A9A]'}`}
                >
                  {t('storyTemplates.save')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        ) : null}

        {value ? (
          <TouchableOpacity
            testID="template-remove"
            onPress={() => {
              onChange(null);
              close();
            }}
            className="h-10 items-center justify-center"
          >
            <Text className="font-cairo-semibold text-[13px] text-[#B42318]">{t('storyTemplates.remove')}</Text>
          </TouchableOpacity>
        ) : null}
      </ScrollView>
    </ClientSheet>
  );
});

TemplateSheet.displayName = 'TemplateSheet';
export default TemplateSheet;
