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

export default function SellPropertyTab() {
  // A company's or office's ad always states its price (Ministry of Commerce)
  const priceLocked = usePriceRequired();
  const { showPrice, price, showIncome, propertyIncome, adDetails, updateField } =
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
        locked={priceLocked}
      />

      <PriceToggleField
        label={t('activity.favorites.income')}
        testID="toggle-income"
        showPrice={showIncome}
        onTogglePrice={(val) => updateField('showIncome', val)}
        price={propertyIncome}
        onChangePrice={(text) => updateField('propertyIncome', text)}
        required
      />

      <ContactToggles />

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
