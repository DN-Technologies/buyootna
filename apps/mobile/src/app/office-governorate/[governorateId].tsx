import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useMemo, useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import ActivitySuccessToast from '@/features/individual/components/activity/ActivitySuccessToast';
import { useActivityToast } from '@/features/individual/hooks/useActivityToast';
import { useAdActions } from '@/features/individual/hooks/useAdActions';
import { useOfficeStartNewAd } from '@/features/office/components/add/useOfficeStartNewAd';
import MultiSelectBar from '@/features/office/properties/components/MultiSelectBar';
import OfficeAdCard from '@/features/office/properties/components/OfficeAdCard';
import OfficeAdSheets, {
  type OfficeAdSheetsHandle,
} from '@/features/office/properties/components/OfficeAdSheets';
import type { OfficeConfirm } from '@/features/office/properties/components/OfficeConfirmSheet';
import OfficeEmptyState from '@/features/office/properties/components/OfficeEmptyState';
import OfficePropertiesHeader from '@/features/office/properties/components/OfficePropertiesHeader';
import OptionsMenu, {
  type OptionsMenuItem,
} from '@/features/office/properties/components/OptionsMenu';
import UnderlineTabs from '@/features/office/properties/components/UnderlineTabs';
import {
  areasOf,
  dealCounts,
  GOVERNORATE_FILTER_OPTIONS,
  GOVERNORATE_SORT_OPTIONS,
  type GovernorateAdFilter,
  governorateAds,
  type GovernorateAdSort,
  visibleAds,
} from '@/features/office/properties/officeProperties';
import { useCloseAd } from '@/features/office/properties/useCloseAd';
import {
  useOfficeBulkActions,
  useOfficeProperties,
} from '@/features/office/properties/useOfficeProperties';
import SelectionDrawer from '@/shared/components/filters/SelectionDrawer';
import RadioSelectionSheet from '@/shared/components/profile/RadioSelectionSheet';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import { t } from '@/shared/i18n';
import {
  governorateTitle,
  OFFICE_DEAL_TABS,
  type OfficeDeal,
} from '@/shared/utils/office/officeListings';
import { TEXT_DIR } from '@/shared/utils/rtlText';

/** One governorate of the office's own ads (Figma 4494:145820). */
export default function OfficeGovernorateAdsScreen() {
  const router = useRouter();
  // «اضافة اعلان»: the package check first, as the «+» sheet (QA: no ads
  // left, the form opened)
  const newAd = useOfficeStartNewAd();
  const insets = useSafeAreaInsets();
  const { governorateId = 'other' } = useLocalSearchParams<{
    governorateId: string;
  }>();
  const data = useOfficeProperties();
  const bulk = useOfficeBulkActions();
  const { triggerToast, ...toast } = useActivityToast();
  const sheets = useRef<OfficeAdSheetsHandle>(null);
  const filterRef = useRef<BottomSheetModal>(null);
  const sortRef = useRef<BottomSheetModal>(null);
  const areaRef = useRef<any>(null);

  const [areaId, setAreaId] = useState<string | null>(null);
  const [deal, setDeal] = useState<OfficeDeal>('SALE');
  const [filter, setFilter] = useState<GovernorateAdFilter>('ALL');
  const [sort, setSort] = useState<GovernorateAdSort>('ALL');
  const [menuOpen, setMenuOpen] = useState(false);
  const [selecting, setSelecting] = useState(false);
  const [picked, setPicked] = useState<Set<string>>(new Set());

  const inGovernorate = useMemo(
    () => governorateAds(data.ads, governorateId, areaId),
    [data.ads, governorateId, areaId],
  );
  const counts = useMemo(() => dealCounts(inGovernorate), [inGovernorate]);
  const shown = useMemo(
    () => visibleAds(inGovernorate, deal, filter, sort),
    [inGovernorate, deal, filter, sort],
  );
  const areas = areasOf(governorateId);
  const area = areas.find((a) => a.id === areaId) ?? null;

  const adActions = useAdActions({
    refetch: data.refetch,
    triggerToast,
    freeAdsRemaining: data.freeAdsRemaining,
    listedAds: inGovernorate,
  });

  const stopSelecting = () => {
    setSelecting(false);
    setPicked(new Set());
  };

  const ask = (
    confirm: OfficeConfirm,
    ids: string[],
    action: 'hide' | 'show' | 'delete',
    done: string,
  ) =>
    sheets.current?.confirm(confirm, async () => {
      if (await bulk.run(action, ids)) {
        stopSelecting();
        triggerToast(done);
      }
    });

  const shownIds = inGovernorate.filter((ad) => !ad.isHidden).map((ad) => ad.id);
  const hiddenIds = inGovernorate.filter((ad) => ad.isHidden).map((ad) => ad.id);

  // Figma 4494:147363 (with hidden ads) / 5734:146977 (without)
  const menuItems: OptionsMenuItem[] = inGovernorate.length
    ? [
        { key: 'multi-select', label: t('officeApp.multiSelect'), onPress: () => setSelecting(true) },
        ...(hiddenIds.length
          ? [
              {
                key: 'show-hidden',
                label: t('officeApp.ads.showHidden'),
                onPress: () =>
                  ask({ kind: 'showHidden' }, hiddenIds, 'show', t('officeApp.ads.shown')),
              },
            ]
          : []),
        ...(shownIds.length
          ? [
              {
                key: 'hide-all',
                label: t('officeApp.ads.hideAll'),
                onPress: () =>
                  ask(
                    { kind: 'hideAll', scope: 'governorate' },
                    shownIds,
                    'hide',
                    t('officeApp.ads.hidden'),
                  ),
              },
            ]
          : []),
        {
          key: 'delete-all',
          label: t('officeApp.delete'),
          danger: true,
          onPress: () =>
            ask(
              { kind: 'deleteAll', scope: 'governorate' },
              inGovernorate.map((ad) => ad.id),
              'delete',
              t('officeApp.ads.deleted'),
            ),
        },
      ]
    : [];

  const pickedAds = inGovernorate.filter((ad) => picked.has(ad.id));
  const togglePick = (id: string) =>
    setPicked((current) => {
      const next = new Set(current);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const closing = useCloseAd({ ads: inGovernorate, sheets, bulk, notify: triggerToast });

  const dealTabs = OFFICE_DEAL_TABS.map((t) => ({
    id: t.id,
    label: `${t.label} (${counts[t.id]})`,
  }));

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'left', 'right']}>
      <ContentContainer className="flex-1">
        <OfficePropertiesHeader
          title={governorateTitle(governorateId)}
          onBackPress={() => router.back()}
          onMenuPress={menuItems.length && !selecting ? () => setMenuOpen(true) : undefined}
        />

        {/* المنطقة, then the filter and sort buttons (RTL: dropdown on the right) */}
        <View className="flex-row items-center px-4 pt-3" style={{ gap: 10 }}>
          <TouchableOpacity
            testID="governorate-area"
            accessibilityRole="button"
            onPress={() => areaRef.current?.present()}
            disabled={areas.length === 0}
            className="h-[42px] flex-1 flex-row items-center justify-between rounded-full border border-[#ECECEC] bg-[#F9FAFE] px-3.5"
          >
            <Text
              numberOfLines={1}
              className="flex-1 font-cairo-medium text-[13px] leading-[20px] text-[#111111]"
              style={{ ...TEXT_DIR, includeFontPadding: false, textAlignVertical: 'center' }}
            >
              {area?.label ?? t('discover.area')}
            </Text>
            <Image
              source={require('@/assets/icons/office-properties/chevron-down.svg')}
              // Figma turns this chevron a quarter (-90°) to point down
              style={{ width: 15, height: 15, transform: [{ rotate: '-90deg' }] }}
            />
          </TouchableOpacity>
          <TouchableOpacity
            testID="governorate-filter"
            accessibilityRole="button"
            accessibilityLabel={t('officeApp.filter')}
            onPress={() => filterRef.current?.present()}
            className="size-[42px] items-center justify-center rounded-full border border-[#ECECEC] bg-[#F9FAFE]"
          >
            <Image
              source={require('@/assets/icons/office-properties/filter.svg')}
              style={{ width: 18, height: 16.11 }}
            />
            {filter !== 'ALL' && (
              <View className="absolute right-2 top-2 h-2 w-2 rounded-full bg-[#15304D]" />
            )}
          </TouchableOpacity>
          <TouchableOpacity
            testID="governorate-sort"
            accessibilityRole="button"
            accessibilityLabel={t('common.sortBy')}
            onPress={() => sortRef.current?.present()}
            className="size-[42px] items-center justify-center rounded-full border border-[#ECECEC] bg-[#F9FAFE]"
          >
            <Image
              source={require('@/assets/icons/office-properties/sort.svg')}
              style={{ width: 20, height: 20 }}
            />
          </TouchableOpacity>
        </View>

        <UnderlineTabs tabs={dealTabs} active={deal} onChange={setDeal} testID="governorate-deals" />

        <ScrollView
          testID="governorate-ads"
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ padding: 16, gap: 12 }}
        >
          {data.isLoading || data.error ? (
            <OfficeEmptyState loading={data.isLoading} error={data.error} message="" />
          ) : shown.length === 0 ? (
            <OfficeEmptyState message={t('officeApp.ads.noneHere')} />
          ) : (
            shown.map((ad) => (
              <OfficeAdCard
                key={ad.id}
                ad={ad}
                onPress={() => adActions.handleOpenAd(ad)}
                selecting={selecting}
                selected={picked.has(ad.id)}
                onToggleSelect={() => togglePick(ad.id)}
              />
            ))
          )}
        </ScrollView>

        {selecting ? (
          <MultiSelectBar
            count={picked.size}
            anyHidden={pickedAds.some((ad) => ad.isHidden)}
            anyShown={pickedAds.length === 0 || pickedAds.some((ad) => !ad.isHidden)}
            onHide={() =>
              ask(
                { kind: 'hideSelected', count: pickedAds.filter((a) => !a.isHidden).length },
                pickedAds.filter((a) => !a.isHidden).map((a) => a.id),
                'hide',
                t('officeApp.ads.hidden'),
              )
            }
            onShow={() =>
              ask(
                { kind: 'showSelected', count: pickedAds.filter((a) => a.isHidden).length },
                pickedAds.filter((a) => a.isHidden).map((a) => a.id),
                'show',
                t('officeApp.ads.shown'),
              )
            }
            onDelete={() =>
              ask(
                { kind: 'deleteSelected', count: pickedAds.length },
                pickedAds.map((a) => a.id),
                'delete',
                t('officeApp.ads.deleted'),
              )
            }
            onCancel={stopSelecting}
            bottomInset={insets.bottom}
          />
        ) : (
          <View className="bg-white px-4 pt-3" style={{ paddingBottom: insets.bottom + 12 }}>
            <TouchableOpacity
              testID="governorate-add-ad"
              activeOpacity={0.85}
              onPress={newAd.start}
              className="h-12 items-center justify-center rounded-3xl bg-[#15304D] px-5"
            >
              <Text className="font-cairo-semibold text-[14px] text-white">{t('officeApp.addAd')}</Text>
            </TouchableOpacity>
          </View>
        )}
      </ContentContainer>

      <OptionsMenu visible={menuOpen} items={menuItems} onClose={() => setMenuOpen(false)} />
      <RadioSelectionSheet
        ref={filterRef}
        title={t('officeApp.filter')}
        options={GOVERNORATE_FILTER_OPTIONS}
        selectedValue={filter}
        onSelect={(value) => setFilter(value as GovernorateAdFilter)}
        snapPoints={['44%']}
      />
      <RadioSelectionSheet
        ref={sortRef}
        title={t('common.sortBy')}
        options={GOVERNORATE_SORT_OPTIONS}
        selectedValue={sort}
        onSelect={(value) => setSort(value as GovernorateAdSort)}
        snapPoints={['50%']}
      />
      <SelectionDrawer
        ref={areaRef}
        title={t('discover.area')}
        data={[{ id: '', label: t('common.all') }, ...areas]}
        selectedItem={area ?? { id: '', label: t('common.all') }}
        onSelect={(item) => setAreaId(item.id || null)}
      />
      <OfficeAdSheets ref={sheets} adActions={adActions} onMarkDone={closing.closeAd} />
      {closing.sheet}
      {newAd.sheets}
      <ActivitySuccessToast
        visible={toast.showToast}
        message={toast.toastMessage}
        subtitle={toast.toastSubtitle}
        bottomOffset={insets.bottom + 90}
        fadeAnim={toast.fadeAnim}
        slideAnim={toast.slideAnim}
      />
    </SafeAreaView>
  );
}
