import { BottomSheetModal, BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { useMemo, useRef } from 'react';
import { Text, View } from 'react-native';

import DrawerTrigger from '@/shared/components/filters/DrawerTrigger';
import PillGroup from '@/shared/components/filters/PillGroup';
import SelectionDrawer from '@/shared/components/filters/SelectionDrawer';
import { t } from '@/shared/i18n';
import { useFilterStore } from '@/shared/store/useFilterStore';
import { AREAS, GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { latinDigits } from '@/shared/utils/latinDigits';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

// --- Configuration Constants ---
const STATUS_OPTIONS = [
  { id: 'land', label: t('discover.category.land') },
  { id: 'building', label: t('discover.category.built') },
];

const EXCHANGE_FEATURE_OPTIONS = [
  { id: 'pool', label: t('activity.amenity.pool') },
  { id: 'garage', label: t('sharedUi.filters.garage') },
  { id: 'elevator', label: t('activity.amenity.elevator') },
  { id: 'three_streets', label: t('sharedUi.filters.threeStreets') },
  { id: 'front_back', label: t('sharedUi.filters.frontBack') },
  { id: 'corner', label: t('sharedUi.filters.corner') },
  { id: 'one_street', label: t('sharedUi.filters.oneStreet') },
  { id: 'two_streets_corner_detached', label: t('sharedUi.filters.twoStreetsDetached') },
  { id: 'three_streets_detached', label: t('sharedUi.filters.threeStreetsDetached') },
];

export default function ExchangePropertyTab() {
  // 1. Pull the state specifically for THIS tab ('exchange')
  const tabState = useFilterStore((state) => state.exchange);

  // 2. Pull the update function
  const updateField = useFilterStore((state) => state.updateField);

  // --- Modal Drawer Refs ---
  const govDrawerRef = useRef<BottomSheetModal>(null);
  const areaDrawerRef = useRef<BottomSheetModal>(null);

  // Helper function to keep JSX clean
  const setField = (field: keyof typeof tabState, value: any) => {
    updateField('exchange', field, value);
  };

  // Dynamically resolve areas based on selected governorates, or show all if none selected
  const areasToDisplay = useMemo(() => {
    let baseAreas = [];
    if (tabState.govs && tabState.govs.length > 0) {
      baseAreas = tabState.govs.flatMap((gov) => AREAS[gov.id] || []);
    } else {
      baseAreas = Object.values(AREAS).flat();
    }
    // Prepend the "All" (الكل) option
    return [{ id: 'all', label: t('common.all') }, ...baseAreas];
  }, [tabState.govs]);

  // Format comma-separated labels for trigger buttons
  const formattedGovValue = useMemo(() => {
    if (!tabState.govs || tabState.govs.length === 0) return undefined;
    return tabState.govs.map((g) => placeName(g)).join('، ');
  }, [tabState.govs]);

  const formattedAreaValue = useMemo(() => {
    if (!tabState.areas || tabState.areas.length === 0) return undefined;
    return tabState.areas.map((a) => placeName(a)).join('، ');
  }, [tabState.areas]);

  return (
    <View className="flex-1">
      <BottomSheetScrollView
        className="flex-1"
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 20,
          paddingTop: 16,
          paddingBottom: 120,
        }}
      >
        {/* --- 1. Location Selection (Governorate & Area) --- */}
        <View className="mb-2 w-full flex-row gap-3">
          <DrawerTrigger
            label={t('forms.governorate')}
            placeholder={t('forms.chooseGovernorate')}
            value={formattedGovValue}
            onPress={() => govDrawerRef.current?.present()}
          />
          <DrawerTrigger
            label={t('forms.area')}
            placeholder={t('forms.chooseArea')}
            value={formattedAreaValue}
            onPress={() => areaDrawerRef.current?.present()}
          />
        </View>

        {/* --- 2. Timeline Requirements (Request Year & Required Year) --- */}
        <View className="mb-6 w-full flex-row gap-3">
          <View className="flex-1">
            <Text
              className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('bstories.matching.criterionLabel.years')}
            </Text>
            <View className="h-[40px] justify-center rounded-md border border-gray-200 bg-white px-4">
              <BottomSheetTextInput
                className={`h-10 ${INPUT_ALIGN_CLASS} font-cairo text-[13px] leading-[22px] text-[#111111]`}
                placeholder="2019"
                placeholderTextColor="#D1D5DB"
                keyboardType="numeric"
                maxLength={4}
                value={tabState.requestYear}
                onChangeText={(text) => ((value) => setField('requestYear', value))(latinDigits(text))}
                style={CONTENT_TEXT}
              />
            </View>
          </View>

          <View className="flex-1">
            <Text
              className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
              style={TEXT_DIR}
            >
              {t('discover.filter.requiredYear')}
            </Text>
            <View className="h-[40px] justify-center rounded-md border border-gray-200 bg-white px-4">
              <BottomSheetTextInput
                className={`h-10 ${INPUT_ALIGN_CLASS} font-cairo text-[13px] leading-[22px] text-[#111111]`}
                placeholder="2023"
                placeholderTextColor="#D1D5DB"
                keyboardType="numeric"
                maxLength={4}
                value={tabState.requiredYear}
                onChangeText={(text) => ((value) => setField('requiredYear', value))(latinDigits(text))}
                style={CONTENT_TEXT}
              />
            </View>
          </View>
        </View>

        {/* --- 3. Property Status (Single Selection) --- */}
        <PillGroup
          title={t('discover.filter.state')}
          options={STATUS_OPTIONS}
          multiSelect={false}
          value={tabState.status}
          onChange={(value) => setField('status', value)}
        />

        {/* --- 4. Total Area Input --- */}
        <View className="mb-6 w-full">
          <Text
              className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
              style={TEXT_DIR}
          >
            {t('bstories.matching.criterionLabel.areaSize')}
          </Text>
          <View className="h-[40px] flex-row items-center justify-between rounded-md border border-gray-200 bg-white px-4">
            <BottomSheetTextInput
              className={`mr-2 h-10 flex-1 ${INPUT_ALIGN_CLASS} font-cairo text-[13px] leading-[22px] text-[#111111]`}
              placeholder="300"
              placeholderTextColor="#D1D5DB"
              keyboardType="numeric"
              value={tabState.areaSize}
              onChangeText={(text) => ((value) => setField('areaSize', value))(latinDigits(text))}
              style={CONTENT_TEXT}
            />
            <Text className="font-cairo text-xs leading-[22px] text-[#989898]">
              {t('discover.unit.sqm')}
            </Text>
          </View>
        </View>

        {/* --- 5. Custom Structural Features (Multi-Selection) --- */}
        <PillGroup
          title={t('activity.alerts.amenities')}
          options={EXCHANGE_FEATURE_OPTIONS}
          multiSelect={true}
          value={tabState.features}
          onChange={(value) => setField('features', value)}
        />
      </BottomSheetScrollView>

      {/* --- Drawers (Rendered outside the scrollview but inside the tab) --- */}
      <SelectionDrawer
        ref={govDrawerRef}
        title={t('forms.chooseGovernorate')}
        data={GOVERNORATES}
        multiSelect={true}
        selectedItems={tabState.govs}
        onSelectMultiple={(selectedGovs) => {
          setField('govs', selectedGovs);
          if (selectedGovs.length > 0) {
            const allowedAreaIds = new Set(
              selectedGovs.flatMap((gov) => (AREAS[gov.id] || []).map((a) => a.id))
            );
            const updatedAreas = tabState.areas.filter(
              (area) => area.id === 'all' || allowedAreaIds.has(area.id)
            );
            setField('areas', updatedAreas);
          }
        }}
      />
      <SelectionDrawer
        ref={areaDrawerRef}
        title={t('forms.chooseArea')}
        data={areasToDisplay}
        multiSelect={true}
        selectedItems={tabState.areas}
        onSelectMultiple={(selectedAreas) => setField('areas', selectedAreas)}
      />
    </View>
  );
}
