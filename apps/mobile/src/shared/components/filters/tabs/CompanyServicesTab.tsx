import { BottomSheetModal, BottomSheetScrollView, BottomSheetTextInput } from '@gorhom/bottom-sheet';
import { useMemo, useRef } from 'react';
import { Text, View } from 'react-native';

import DrawerTrigger from '@/shared/components/filters/DrawerTrigger';
import InlineDropdown from '@/shared/components/filters/InlineDropdown';
import SelectionDrawer from '@/shared/components/filters/SelectionDrawer';
import { t } from '@/shared/i18n';
import { useFilterStore } from '@/shared/store/useFilterStore';
import { AREAS, GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { CONTENT_TEXT, INPUT_ALIGN_CLASS, TEXT_DIR } from '@/shared/utils/rtlText';

// --- Configuration Constants ---
const SPECIALTY_OPTIONS = [
  { id: 'finishing', label: t('sharedUi.specialty.finishing') },
  { id: 'plumbing', label: t('sharedUi.specialty.plumbing') },
  { id: 'networks', label: t('company.sample.networks') },
  { id: 'interior_design', label: t('sharedUi.specialty.interiorDesign') },
  { id: 'furniture', label: t('sharedUi.specialty.furnitureAlt') },
  { id: 'engineering_office', label: t('sharedUi.specialty.engineeringOffices') },
  { id: 'contractors', label: t('sharedUi.specialty.contractorsBuilders') },
  { id: 'decorations', label: t('sharedUi.specialty.decorations') },
  { id: 'tiles', label: t('sharedUi.specialty.tiles') },
  { id: 'heaters', label: t('sharedUi.specialty.heaters') },
];

export default function CompanyServicesTab() {
  // 1. Pull the state specifically for THIS tab ('companies')
  const tabState = useFilterStore((state) => state.companies);

  // 2. Pull the update function
  const updateField = useFilterStore((state) => state.updateField);

  // --- Modal Drawer Refs ---
  const govDrawerRef = useRef<BottomSheetModal>(null);
  const areaDrawerRef = useRef<BottomSheetModal>(null);

  // Helper function to keep JSX clean
  const setField = (field: keyof typeof tabState, value: any) => {
    updateField('companies', field, value);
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
        {/* --- 1. Specialty Dropdown --- */}
        <InlineDropdown
          title={t('discover.quote.specialty')}
          placeholder={t('sharedUi.filters.specialtyPlaceholder')}
          options={SPECIALTY_OPTIONS}
          value={tabState.specialty}
          onChange={(value) => setField('specialty', value)}
        />

        {/* --- 2. Request Type Text Input --- */}
        <View className="mb-6 w-full">
          <Text
            className="mb-1 font-cairo text-sm leading-[22px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('discover.quote.requestType')}
          </Text>
          <View className="h-[40px] justify-center rounded-md border border-gray-200 bg-white px-4">
            <BottomSheetTextInput
              className={`h-10 ${INPUT_ALIGN_CLASS} font-cairo text-[13px] leading-[22px] text-[#111111]`}
              placeholder={t('sharedUi.filters.servicePlaceholder')}
              placeholderTextColor="#D1D5DB"
              value={tabState.requestType}
              onChangeText={(value) => setField('requestType', value)}
              style={CONTENT_TEXT}
            />
          </View>
        </View>

        {/* --- 3. Location Selection (Governorate & Area) --- */}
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
      </BottomSheetScrollView>

      {/* --- Modal Layout Drawers --- */}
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
