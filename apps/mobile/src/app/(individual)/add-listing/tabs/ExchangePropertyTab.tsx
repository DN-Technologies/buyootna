import { View } from 'react-native';

import AdLevelSection from '@/shared/components/add-listing/AdLevelSection';
import ContactToggles from '@/shared/components/add-listing/ContactToggles';
import { TextAreaField } from '@/shared/components/add-listing/FormField';
import PriceToggleField from '@/shared/components/add-listing/PriceToggleField';
import SectionTitle from '@/shared/components/add-listing/SectionTitle';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';

export default function ExchangePropertyTab() {
  const { showPrice, price, allocationState, adDetails, updateField } =
    useListingStore();

  return (
    <View className="w-full" style={{ gap: 16 }}>
      <SectionTitle>{t('discover.addListing.priceDetails')}</SectionTitle>

      <PriceToggleField
        label={t('discover.price')}
        testID="toggle-price"
        showPrice={showPrice}
        onTogglePrice={(val) => updateField('showPrice', val)}
        price={price}
        onChangePrice={(text) => updateField('price', text)}
        required
      />

      <ContactToggles />

      <TextAreaField
        label={t('discover.addListing.allocation')}
        testID="input-allocation"
        placeholder={t('discover.addListing.allocationPlaceholder')}
        value={allocationState}
        onChangeText={(text) => updateField('allocationState', text)}
      />

      <TextAreaField
        label={t('discover.addListing.details')}
        required
        testID="input-details"
        placeholder={t('discover.addListing.detailsPlaceholder')}
        value={adDetails}
        onChangeText={(text) => updateField('adDetails', text)}
      />

      <AdLevelSection />
    </View>
  );
}
