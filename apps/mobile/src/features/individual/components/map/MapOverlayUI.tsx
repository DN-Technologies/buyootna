import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useMemo, useState } from 'react';
import { Pressable, Text, TouchableOpacity, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import MapDropdownMenu from '@/features/individual/components/map/MapDropdownMenu';
import { MAP_CATEGORIES, type MapPinType } from '@/features/individual/services/map.service';
import { t } from '@/shared/i18n';
import { AREAS, GOVERNORATES } from '@/shared/utils/data/locations';

const FILTER_ICON = require('@/assets/icons/map/filter.svg');
const LIST_ICON = require('@/assets/icons/map/list-view.svg');
const CHEVRON = require('@/assets/icons/map/chevron-down.svg');

interface MapOverlayUIProps {
  activeCategory: MapPinType;
  onCategoryChange: (category: MapPinType) => void;
  // One governorate and one area ('' for «الكل»), as in the design
  governorateId: string;
  areaId: string;
  onGovernorateChange: (id: string) => void;
  onAreaChange: (id: string) => void;
  // Opens the filter sheet; without it (شركات) the button opens المحافظة
  onOpenFilters?: () => void;
  // The red count on the filter button (211:51307)
  activeFilters: number;
}

type OpenMenu = 'gov' | 'area' | null;

/**
 * Figma «Map filtter» (5210:104348): the filter button, the tabs in a pill
 * and the list switch; under it, over the map, the المحافظة / المنطقة chips
 * with their menus (221:16943, 221:17068).
 */
export default function MapOverlayUI({
  activeCategory,
  onCategoryChange,
  governorateId,
  areaId,
  onGovernorateChange,
  onAreaChange,
  onOpenFilters,
  activeFilters,
}: MapOverlayUIProps) {
  const insets = useSafeAreaInsets();
  const router = useRouter();
  const [openMenu, setOpenMenu] = useState<OpenMenu>(null);

  const governorates = useMemo(
    () => GOVERNORATES.map((g) => ({ id: g.id, label: g.label })),
    [],
  );
  const areas = useMemo(
    () => (governorateId ? (AREAS[governorateId] ?? []) : []).map((a) => ({ id: a.id, label: a.label })),
    [governorateId],
  );
  const govLabel = governorates.find((g) => g.id === governorateId)?.label;
  const areaLabel = areas.find((a) => a.id === areaId)?.label;
  // المنطقة waits for a governorate (muted until then)
  const areaEnabled = !!governorateId;

  // The list switch: back to where the map was opened (the home list)
  const toList = () =>
    router.canGoBack() ? router.back() : router.replace('/(individual)/home');

  return (
    <View pointerEvents="box-none" className="absolute inset-x-0 top-0 z-10">
      {/* Tapping outside an open menu closes it */}
      {openMenu ? (
        <Pressable
          testID="map-menu-backdrop"
          onPress={() => setOpenMenu(null)}
          className="absolute inset-0"
          style={{ height: 2000 }}
        />
      ) : null}

      <View className="bg-white pb-3" style={{ paddingTop: insets.top + 8 }}>
        <View className="h-10 flex-row items-center gap-2 px-4">
          {/* Right: the list switch (Figma «saved») */}
          <TouchableOpacity
            testID="map-list-view"
            accessibilityRole="button"
            accessibilityLabel={t('discover.map.showList')}
            activeOpacity={0.7}
            onPress={toList}
            className="h-[42px] w-8 items-center justify-center"
          >
            <Image source={LIST_ICON} style={{ width: 22, height: 22 }} />
          </TouchableOpacity>

          {/* The tabs, بيع on the right */}
          <View className="h-10 flex-1 flex-row items-center gap-2 rounded-full border border-[#ECECEC] bg-[#F9FAFE] px-[18px]">
            {MAP_CATEGORIES.map((cat) => {
              const active = activeCategory === cat.id;
              return (
                <TouchableOpacity
                  key={cat.id}
                  testID={`map-tab-${cat.label}`}
                  activeOpacity={0.7}
                  onPress={() => onCategoryChange(cat.id)}
                  className="h-10 flex-1 items-center justify-between pt-[11px]"
                >
                  <Text
                    className={`text-[14px] leading-[17px] ${
                      active ? 'font-cairo-bold text-[#15304D]' : 'font-cairo text-[#6B6A6A]'
                    }`}
                  >
                    {cat.label}
                  </Text>
                  <View
                    className="h-[2px] w-full rounded-t-[6px]"
                    style={{ backgroundColor: active ? '#15304D' : 'transparent' }}
                  />
                </TouchableOpacity>
              );
            })}
          </View>

          {/* Left: filters, with how many are on */}
          <TouchableOpacity
            testID="map-filters"
            accessibilityRole="button"
            accessibilityLabel={t('discover.map.filters')}
            activeOpacity={0.7}
            onPress={onOpenFilters ?? (() => setOpenMenu('gov'))}
            className="size-8 items-center justify-center rounded-full border border-[#ECECEC] bg-[#F9FAFE]"
          >
            <Image source={FILTER_ICON} style={{ width: 17.6, height: 17.6 }} />
            {activeFilters > 0 ? (
              <View
                testID="map-filters-count"
                className="absolute -left-[1.6px] top-0 size-[12.8px] items-center justify-center rounded-full bg-[#D12121]"
              >
                <Text className="font-cairo-bold text-[8px] leading-[10px] text-white">{activeFilters}</Text>
              </View>
            ) : null}
          </TouchableOpacity>
        </View>
      </View>

      {/* Over the map: المحافظة on the right, المنطقة on the left */}
      <View pointerEvents="box-none" className="mt-3 flex-row justify-center gap-2 px-4">
        <View className="w-[160px]">
          <Chip
            testID="map-chip-governorate"
            label={govLabel ?? t('discover.governorate')}
            filled
            onPress={() => setOpenMenu((m) => (m === 'gov' ? null : 'gov'))}
          />
          {openMenu === 'gov' ? (
            <View className="absolute right-0 top-[42px]">
              <MapDropdownMenu
                testID="map-menu-governorate"
                options={governorates}
                selectedId={governorateId}
                onSelect={(id) => {
                  setOpenMenu(null);
                  onGovernorateChange(id);
                }}
              />
            </View>
          ) : null}
        </View>
        <View className="w-[160px]">
          <Chip
            testID="map-chip-area"
            label={areaLabel ?? t('discover.area')}
            filled={areaEnabled}
            onPress={() => areaEnabled && setOpenMenu((m) => (m === 'area' ? null : 'area'))}
          />
          {openMenu === 'area' ? (
            <View className="absolute right-0 top-[42px]">
              <MapDropdownMenu
                testID="map-menu-area"
                options={areas}
                selectedId={areaId}
                onSelect={(id) => {
                  setOpenMenu(null);
                  onAreaChange(id);
                }}
              />
            </View>
          ) : null}
        </View>
      </View>
    </View>
  );
}

/** A chip: its value in the middle, the chevron on the left. */
function Chip({
  label,
  filled,
  onPress,
  testID,
}: {
  label: string;
  // Dark text and chevron; muted while it can't be used
  filled: boolean;
  onPress: () => void;
  testID?: string;
}) {
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.8}
      onPress={onPress}
      className="h-9 w-[160px] flex-row items-center justify-between rounded-[16px] border border-[#E2E8F0] bg-white px-3"
      style={{
        shadowColor: '#3D3D3D',
        shadowOpacity: 0.25,
        shadowRadius: 0.6,
        shadowOffset: { width: 0, height: 0 },
      }}
    >
      {/* Same width as the chevron, so the label sits in the middle */}
      <View style={{ width: 15 }} />
      <Text
        numberOfLines={1}
        className="flex-1 text-center font-cairo-medium text-[13px]"
        // Cairo's line box sits high: lowered to the chip's middle
        style={{ color: filled ? '#111111' : '#A0A0A0', lineHeight: 18, includeFontPadding: false, marginTop: 6 }}
      >
        {label}
      </Text>
      <Image
        source={CHEVRON}
        style={{ width: 15, height: 15 }}
        tintColor={filled ? '#111111' : undefined}
      />
    </TouchableOpacity>
  );
}
