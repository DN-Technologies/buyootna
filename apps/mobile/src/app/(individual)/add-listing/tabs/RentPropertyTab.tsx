import { View } from 'react-native';

import AdLevelSection from '@/shared/components/add-listing/AdLevelSection';
import ContactToggles from '@/shared/components/add-listing/ContactToggles';
import { TextAreaField } from '@/shared/components/add-listing/FormField';
import PriceToggleField, {
  usePriceRequired,
} from '@/shared/components/add-listing/PriceToggleField';
import SectionTitle from '@/shared/components/add-listing/SectionTitle';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';

export default function RentPropertyTab() {
  // A company's or office's ad always states its price (Ministry of Commerce)
  const priceLocked = usePriceRequired();
  const {
    showPrice,
    monthlyRent,
    additionalExpenses,
    rentConditions,
    adDetails,
    updateField,
  } = useListingStore();

  return (
    <View className="w-full" style={{ gap: 16 }}>
      <SectionTitle>{t('discover.addListing.priceDetails')}</SectionTitle>

      <PriceToggleField
        label={t('discover.addListing.monthlyRent')}
        testID="toggle-price"
        showPrice={showPrice}
        onTogglePrice={(val) => updateField('showPrice', val)}
        price={monthlyRent}
        onChangePrice={(text) => updateField('monthlyRent', text)}
        required
        locked={priceLocked}
      />

      <ContactToggles />

      <TextAreaField
        label={t('discover.addListing.extraCosts')}
        placeholder={t('discover.addListing.extraCostsPlaceholder')}
        value={additionalExpenses}
        onChangeText={(text) => updateField('additionalExpenses', text)}
      />

      <TextAreaField
        label={t('discover.addListing.rentTerms')}
        placeholder={t('discover.addListing.rentTermsPlaceholder')}
        value={rentConditions}
        onChangeText={(text) => updateField('rentConditions', text)}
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
