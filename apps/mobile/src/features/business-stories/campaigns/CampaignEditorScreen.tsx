import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQuery } from '@tanstack/react-query';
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

import ExpiryDatePicker from '@/features/company/verification/ExpiryDatePicker';
import BottomBar from '@/features/company-clients/components/BottomBar';
import ClientsHeader from '@/features/company-clients/components/ClientsHeader';
import { SheetButton } from '@/features/company-clients/components/ClientSheet';
import CheckRow from '@/features/company-clients/lists/CheckRow';
import { userService } from '@/shared/api/user.service';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { INPUT_ALIGN, TEXT_DIR } from '@/shared/utils/rtlText';

import { audienceLabel, EVERYONE, nothingChosen, type StoryAudienceChoice } from '../audience/audience';
import AudienceSheet from '../audience/AudienceSheet';
import { AUDIENCE_TEXT } from '../audience/strings';
import { listingSubject } from '../leads/LeadParts';
import {
  canJoin,
  dayLabel,
  dayOfPicked,
  endOfDay,
  kuwaitDayOf,
  pickedOf,
  startOfDay,
} from './campaign';
import CampaignStatsTab from './CampaignStatsTab';
import CampaignStatusPanel from './CampaignStatusPanel';
import CampaignStoriesRow from './CampaignStoriesRow';
import { useCampaign, useCampaignMutations } from './useCampaigns';

const NEW = 'new';

function Label({ children }: { children: string }) {
  return (
    <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#111111]">
      {children}
    </Text>
  );
}

function Hint({ children, testID }: { children: string; testID?: string }) {
  return (
    <Text testID={testID} style={TEXT_DIR} className="font-cairo text-[12px] leading-[18px] text-[#6B6A6A]">
      {children}
    </Text>
  );
}

/** «من» or «إلى»: the day, or «اختر التاريخ»; ✕ takes it off. */
function DateRow({
  testID,
  label,
  day,
  onPress,
  onClear,
}: {
  testID: string;
  label: string;
  day: string | null;
  onPress: () => void;
  onClear: () => void;
}) {
  return (
    <View className="h-11 flex-1 flex-row items-center gap-2 rounded-md border border-[#ECECEC] bg-white px-3">
      <TouchableOpacity
        testID={testID}
        accessibilityRole="button"
        activeOpacity={0.7}
        onPress={onPress}
        className="flex-1 flex-row items-center gap-2"
      >
        <Feather name="calendar" size={16} color="#15304D" />
        <Text style={TEXT_DIR} className="font-cairo text-[13px] text-[#6B6A6A]">
          {label}
        </Text>
        <Text style={TEXT_DIR} className="flex-1 font-cairo-semibold text-[14px] text-[#111111]" numberOfLines={1}>
          {day ? dayLabel(day) : t('storyCampaigns.pickDate')}
        </Text>
      </TouchableOpacity>
      {day && (
        <TouchableOpacity
          testID={`${testID}-clear`}
          accessibilityLabel={t('storyCampaigns.clearDate')}
          hitSlop={8}
          onPress={onClear}
        >
          <Feather name="x" size={16} color="#6B6A6A" />
        </TouchableOpacity>
      )}
    </View>
  );
}

/**
 * Business Stories E1: make or change a campaign. Its name and
 * description, its listings (the business's active ones; one that closed
 * since stays, flagged), the audience its stories start with, and its
 * dates (Kuwait days). A saved one also shows its stories and «قصة جديدة
 * في الحملة», which opens the composer already in it.
 */
export default function CampaignEditorScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const isNew = !id || id === NEW;
  const existing = useCampaign(isNew ? undefined : id);
  const { save, remove, act } = useCampaignMutations();
  const identityId = useAuthStore((s) => s.activeIdentity?.id ?? '');
  // The composer's own list of the business's active ads (same cache)
  const listings = useQuery({
    queryKey: ['stories', identityId, 'my-listings'],
    queryFn: () => userService.getUserProperties(identityId),
    enabled: !!identityId,
  });

  const [name, setName] = useState('');
  const [description, setDescription] = useState('');
  const [propertyIds, setPropertyIds] = useState<string[]>([]);
  const [audience, setAudience] = useState<StoryAudienceChoice>(EVERYONE);
  const [startDay, setStartDay] = useState<string | null>(null);
  const [endDay, setEndDay] = useState<string | null>(null);
  const [picking, setPicking] = useState<'start' | 'end' | null>(null);
  const [loaded, setLoaded] = useState(isNew);
  // E2: «التفاصيل» / «الأداء» (a saved campaign only)
  const [tab, setTab] = useState<'details' | 'stats'>('details');
  const audienceSheet = useRef<BottomSheetModal>(null);

  // Fill in once with the saved campaign
  useEffect(() => {
    if (loaded || !existing.data) return;
    const c = existing.data;
    setName(c.name);
    setDescription(c.description ?? '');
    setPropertyIds(c.listings.map((l) => l.id));
    setAudience(c.audience ?? EVERYONE);
    setStartDay(c.startsAt ? kuwaitDayOf(c.startsAt) : null);
    setEndDay(c.endsAt ? kuwaitDayOf(c.endsAt) : null);
    setLoaded(true);
  }, [existing.data, loaded]);

  const active = listings.data ?? [];
  const activeIds = new Set(active.map((p) => p.id));
  // Ones in the campaign that aren't active any more: kept, flagged
  const closed = (existing.data?.listings ?? []).filter(
    (l) => !activeIds.has(l.id) && propertyIds.includes(l.id),
  );
  const toggle = (listingId: string) =>
    setPropertyIds((ids) =>
      ids.includes(listingId) ? ids.filter((x) => x !== listingId) : [...ids, listingId],
    );

  const onSave = () => {
    if (!name.trim()) {
      showAlert(t('common.notice'), t('storyCampaigns.nameRequired'));
      return;
    }
    if (nothingChosen(audience)) {
      showAlert(t('common.notice'), AUDIENCE_TEXT.nobodyChosen);
      return;
    }
    if (startDay && endDay && endDay < startDay) {
      showAlert(t('common.notice'), t('storyCampaigns.datesOrder'));
      return;
    }
    save.mutate(
      {
        id: isNew ? undefined : id,
        input: {
          name: name.trim(),
          description: description.trim() || null,
          propertyIds,
          audience: audience.mode === 'EVERYONE' ? null : audience,
          startsAt: startDay ? startOfDay(startDay) : null,
          endsAt: endDay ? endOfDay(endDay) : null,
        },
      },
      {
        // A new one opens as itself, with «القصص»
        onSuccess: (saved) =>
          isNew ? router.replace(`/campaign/${saved.id}` as never) : router.back(),
      },
    );
  };
  const onRemove = () =>
    showAlert(t('storyCampaigns.remove'), t('storyCampaigns.removeConfirm'), [
      { text: t('storyCampaigns.keep'), style: 'cancel' },
      {
        text: t('storyCampaigns.delete'),
        style: 'destructive',
        onPress: () => remove.mutate(id, { onSuccess: () => router.back() }),
      },
    ]);

  const busy = save.isPending || remove.isPending || act.isPending;
  // E3: an archived campaign is read only; a story joins only an open one
  const readOnly = existing.data?.status === 'ARCHIVED';
  const joinable = !!existing.data && canJoin(existing.data);
  return (
    <SafeAreaView className="flex-1 bg-[#F8F8F8]" edges={['top', 'left', 'right']}>
      <ClientsHeader
        title={isNew ? t('storyCampaigns.newTitle') : t('storyCampaigns.editTitle')}
        onBack={() => router.back()}
      />
      {!isNew && existing.data && (
        <View className="mx-4 mt-2 flex-row gap-1 rounded-full bg-[#ECEFF3] p-1">
          {(['details', 'stats'] as const).map((id) => (
            <TouchableOpacity
              key={id}
              testID={`campaign-tab-${id}`}
              accessibilityRole="tab"
              accessibilityState={{ selected: tab === id }}
              activeOpacity={0.8}
              onPress={() => setTab(id)}
              className={`h-8 flex-1 items-center justify-center rounded-full ${tab === id ? 'bg-[#15304D]' : ''}`}
            >
              <Text
                className={`font-cairo-semibold text-[13px] ${tab === id ? 'text-white' : 'text-[#15304D]'}`}
              >
                {id === 'details' ? t('storyCampaigns.tabs.details') : t('storyCampaigns.tabs.stats')}
              </Text>
            </TouchableOpacity>
          ))}
        </View>
      )}
      {existing.isError ? (
        <Text
          testID="campaign-load-failed"
          style={TEXT_DIR}
          className="mt-10 px-6 text-center font-cairo text-[14px] text-[#6B6A6A]"
        >
          {t('storyCampaigns.loadFailed')}
        </Text>
      ) : !loaded ? (
        <ActivityIndicator className="mt-10" color="#15304D" />
      ) : tab === 'stats' && existing.data ? (
        <ScrollView className="flex-1" contentContainerStyle={{ padding: 16, paddingBottom: 60 }}>
          <CampaignStatsTab id={id} stories={existing.data.stories} />
        </ScrollView>
      ) : (
        <KeyboardAvoidingView className="flex-1" behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView
            className="flex-1"
            keyboardShouldPersistTaps="handled"
            contentContainerStyle={{ padding: 16, paddingBottom: 150, gap: 18 }}
          >
            {existing.data && (
              <CampaignStatusPanel
                campaign={existing.data}
                busy={act.isPending}
                onAction={(action) => act.mutate({ id, action })}
              />
            )}

            <View
              className="gap-[18px]"
              pointerEvents={readOnly ? 'none' : 'auto'}
              style={readOnly ? { opacity: 0.6 } : undefined}
            >
            <View className="gap-2">
              <Label>{t('storyCampaigns.name')}</Label>
              <TextInput
                testID="campaign-name"
                className="h-11 rounded-md border border-[#ECECEC] bg-white px-3 font-cairo text-[14px] text-[#111111]"
                style={{ textAlign: INPUT_ALIGN }}
                placeholder={t('storyCampaigns.namePlaceholder')}
                placeholderTextColor="#9A9A9A"
                maxLength={60}
                value={name}
                onChangeText={setName}
              />
            </View>

            <View className="gap-2">
              <Label>{t('storyCampaigns.description')}</Label>
              <TextInput
                testID="campaign-description"
                className="min-h-[72px] rounded-md border border-[#ECECEC] bg-white px-3 py-2 font-cairo text-[14px] text-[#111111]"
                style={{ textAlign: INPUT_ALIGN, textAlignVertical: 'top' }}
                placeholder={t('storyCampaigns.descriptionPlaceholder')}
                placeholderTextColor="#9A9A9A"
                maxLength={500}
                multiline
                value={description}
                onChangeText={setDescription}
              />
            </View>

            {!isNew && existing.data && (
              <View className="gap-2">
                <Label>{t('storyCampaigns.stories')}</Label>
                <CampaignStoriesRow stories={existing.data.stories} />
                {joinable && (
                <TouchableOpacity
                  testID="campaign-add-story"
                  activeOpacity={0.8}
                  disabled={busy}
                  onPress={() =>
                    router.push({ pathname: '/stories/new', params: { campaignId: id } } as never)
                  }
                  className="h-11 flex-row items-center justify-center gap-2 rounded-full border border-[#15304D]"
                >
                  <Feather name="plus" size={16} color="#15304D" />
                  <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#15304D]">
                    {t('storyCampaigns.addStory')}
                  </Text>
                </TouchableOpacity>
                )}
              </View>
            )}

            <View className="gap-1">
              <Label>{t('storyCampaigns.listings')}</Label>
              <Hint>{t('storyCampaigns.listingsHint')}</Hint>
              {listings.isLoading ? (
                <ActivityIndicator className="py-3" color="#15304D" />
              ) : active.length === 0 && closed.length === 0 ? (
                <Hint testID="campaign-no-listings">{t('storyCampaigns.noListings')}</Hint>
              ) : (
                <>
                  {active.map((p) => (
                    <CheckRow
                      key={p.id}
                      testID={`campaign-listing-${p.id}`}
                      title={[p.categoryLabel ?? p.type, p.location].filter(Boolean).join(' · ')}
                      checked={propertyIds.includes(p.id)}
                      onPress={() => toggle(p.id)}
                    />
                  ))}
                  {closed.map((l) => (
                    <CheckRow
                      key={l.id}
                      testID={`campaign-listing-${l.id}`}
                      title={listingSubject({ ...l, active: true })}
                      subtitle={t('storyCampaigns.listingClosed')}
                      checked
                      onPress={() => toggle(l.id)}
                    />
                  ))}
                </>
              )}
            </View>

            <View className="gap-2">
              <Label>{t('storyCampaigns.audience')}</Label>
              <TouchableOpacity
                testID="campaign-audience"
                accessibilityRole="button"
                activeOpacity={0.7}
                onPress={() => audienceSheet.current?.present()}
                className="h-11 flex-row items-center gap-2 rounded-md border border-[#ECECEC] bg-white px-3"
              >
                <Feather name={audience.mode === 'EVERYONE' ? 'globe' : 'lock'} size={16} color="#15304D" />
                <Text style={TEXT_DIR} className="flex-1 font-cairo-semibold text-[14px] text-[#111111]" numberOfLines={1}>
                  {audienceLabel(audience)}
                </Text>
              </TouchableOpacity>
              <Hint>{t('storyCampaigns.audienceHint')}</Hint>
            </View>

            <View className="gap-2">
              <Label>{t('storyCampaigns.dates')}</Label>
              <View className="flex-row gap-2">
                <DateRow
                  testID="campaign-start"
                  label={t('storyCampaigns.startsAt')}
                  day={startDay}
                  onPress={() => setPicking('start')}
                  onClear={() => setStartDay(null)}
                />
                <DateRow
                  testID="campaign-end"
                  label={t('storyCampaigns.endsAt')}
                  day={endDay}
                  onPress={() => setPicking('end')}
                  onClear={() => setEndDay(null)}
                />
              </View>
            </View>
            </View>
          </ScrollView>
        </KeyboardAvoidingView>
      )}

      {tab === 'details' && (
      <BottomBar>
        {!readOnly && (
          <SheetButton
            testID="campaign-save"
            label={t('storyCampaigns.save')}
            loading={save.isPending}
            disabled={!loaded || busy}
            onPress={onSave}
          />
        )}
        {!isNew && (
          <SheetButton
            testID="campaign-remove"
            label={t('storyCampaigns.remove')}
            variant="danger"
            disabled={busy}
            onPress={onRemove}
          />
        )}
      </BottomBar>
      )}

      <AudienceSheet ref={audienceSheet} value={audience} onChange={setAudience} />
      {picking && (
        <ExpiryDatePicker
          title={picking === 'start' ? t('storyCampaigns.startsAt') : t('storyCampaigns.endsAt')}
          initial={pickedOf(picking === 'start' ? startDay : (endDay ?? startDay))}
          onChange={(date) => (picking === 'start' ? setStartDay : setEndDay)(dayOfPicked(date))}
          onClose={() => setPicking(null)}
        />
      )}
    </SafeAreaView>
  );
}
