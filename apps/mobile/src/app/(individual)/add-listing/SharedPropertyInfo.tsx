import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useRef, useState } from 'react';
import { View } from 'react-native';

import CategoryDetailsFields from '@/shared/components/add-listing/CategoryDetailsFields';
import PropertyAgeYearsRow from '@/shared/components/add-listing/PropertyAgeYearsRow';
import PropertyCategorySizeRow from '@/shared/components/add-listing/PropertyCategorySizeRow';
import PropertyFeaturesField from '@/shared/components/add-listing/PropertyFeaturesField';
import PropertyLocationRow from '@/shared/components/add-listing/PropertyLocationRow';
import PropertyMapField from '@/shared/components/add-listing/PropertyMapField';
import PropertyStepperRow from '@/shared/components/add-listing/PropertyStepperRow';
import SectionTitle from '@/shared/components/add-listing/SectionTitle';
import SelectionDrawer from '@/shared/components/filters/SelectionDrawer';
import MapPickerModal from '@/shared/components/map/MapPickerModal';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';
import { AREAS, GOVERNORATES } from '@/shared/utils/data/locations';
import {
  categoryOptionsFor,
  getCategoryFields,
} from '@/shared/utils/data/propertyCategories';

// i18n-ok: sample features, never sent
const DEFAULT_MOCK_FEATURES = [
  { id: '1', label: 'حمام سباحة' }, // i18n-ok: a sample
  { id: '2', label: 'كراج' }, // i18n-ok: a sample
  { id: '3', label: 'مصعد' }, // i18n-ok: a sample
  { id: '4', label: 'بطن وظهر' }, // i18n-ok: a sample
  { id: '5', label: 'زاوية' }, // i18n-ok: a sample
  { id: '6', label: 'شارع واحد' }, // i18n-ok: a sample
];

export default function SharedPropertyInfo() {
  const {
    listingType,
    governorate,
    area,
    propertyCategory,
    areaSize,
    automatedNumber,
    rooms,
    baths,
    floors,
    mapLocation,
    mapLocationLabel,
    addressDetails,
    propertyAge,
    requestYear,
    requiredYear,
    features,
    backendFeatures,
    isEdit,
    updateField,
  } = useListingStore();

  const [showMapPicker, setShowMapPicker] = useState(false);

  // Refs for bottom sheet drawers
  const govDrawerRef = useRef<BottomSheetModal>(null);
  const areaDrawerRef = useRef<BottomSheetModal>(null);
  const categoryDrawerRef = useRef<BottomSheetModal>(null);

  // What the picked category has (requirements doc): land shows no rooms,
  // baths or floors; a flat its floor number
  const fields = getCategoryFields(propertyCategory?.id);

  // Dynamic area list based on selected governorate
  const filteredAreas = governorate ? AREAS[governorate.id] || [] : [];

  // Active feature list
  const activeFeatures =
    (listingType === 'sell'
      ? backendFeatures?.sell
      : listingType === 'rent'
        ? backendFeatures?.rent
        : backendFeatures?.exchange) || DEFAULT_MOCK_FEATURES;

  const handleGovernorateSelect = (item: { id: string; label: string }) => {
    updateField('governorate', item);
    updateField('area', null);
  };

  let initialLat: number | undefined;
  let initialLng: number | undefined;
  if (mapLocation && mapLocation.includes(',')) {
    const [latStr, lngStr] = mapLocation.split(',');
    initialLat = parseFloat(latStr);
    initialLng = parseFloat(lngStr);
  }

  return (
    <View className="w-full" style={{ gap: 20 }}>
      <SectionTitle>{t('discover.addListing.propertyInfo')}</SectionTitle>

      <PropertyLocationRow
        governorate={governorate}
        area={area}
        isEdit={isEdit}
        onPressGovernorate={() => govDrawerRef.current?.present()}
        onPressArea={() => areaDrawerRef.current?.present()}
      />

      <PropertyMapField
        mapLocation={mapLocation}
        mapLocationLabel={mapLocationLabel}
        onPress={() => setShowMapPicker(true)}
        onClear={() => {
          updateField('mapLocation', null);
          updateField('mapLocationLabel', null);
          updateField('addressDetails', null);
        }}
      />

      <PropertyCategorySizeRow
        propertyCategory={propertyCategory}
        onPressCategory={() => categoryDrawerRef.current?.present()}
        isEdit={isEdit}
        areaSize={areaSize}
        onChangeAreaSize={(value) => updateField('areaSize', value)}
      />

      <PropertyAgeYearsRow
        listingType={listingType}
        showPropertyAge={fields.propertyAge}
        required={!isEdit}
        requestYear={requestYear}
        onChangeRequestYear={(value) => updateField('requestYear', value)}
        requiredYear={requiredYear}
        onChangeRequiredYear={(value) => updateField('requiredYear', value)}
        propertyAge={propertyAge}
        onChangePropertyAge={(value) => updateField('propertyAge', value)}
        automatedNumber={automatedNumber}
        onChangeAutomatedNumber={(value) => updateField('automatedNumber', value)}
      />

      <PropertyStepperRow
        fields={fields}
        floors={floors}
        onChangeFloors={(value) => updateField('floors', value)}
        baths={baths}
        onChangeBaths={(value) => updateField('baths', value)}
        rooms={rooms}
        onChangeRooms={(value) => updateField('rooms', value)}
      />

      {/* What the category adds: floor number, flats, land use, units... */}
      <CategoryDetailsFields />

      <PropertyFeaturesField
        options={activeFeatures}
        selected={features}
        onChange={(labels) => updateField('features', labels)}
      />

      {/* --- Drawers --- */}
      <SelectionDrawer
        ref={govDrawerRef}
        title={t('discover.chooseGovernorate')}
        data={GOVERNORATES}
        onSelect={handleGovernorateSelect}
      />
      <SelectionDrawer
        ref={areaDrawerRef}
        title={t('discover.chooseArea')}
        data={filteredAreas}
        onSelect={(item) => updateField('area', item)}
      />
      <SelectionDrawer
        ref={categoryDrawerRef}
        title={t('activity.alerts.category')}
        data={categoryOptionsFor(listingType)}
        onSelect={(item) => updateField('propertyCategory', item)}
      />

      <MapPickerModal
        visible={showMapPicker}
        onClose={() => setShowMapPicker(false)}
        onConfirm={(addressName, lat, lng, details) => {
          updateField('mapLocation', `${lat},${lng}`);
          updateField('mapLocationLabel', addressName);
          updateField('addressDetails', details ?? null);
        }}
        initialLat={initialLat}
        initialLng={initialLng}
        initialAddressLabel={mapLocationLabel || undefined}
        initialDetails={addressDetails ?? undefined}
      />
    </View>
  );
}
