import { Text, View } from 'react-native';

import FormField, {
  BoxTextInput,
  INPUT_BOX_CLASS,
  TextAreaField,
} from '@/shared/components/add-listing/FormField';
import PhoneInputField from '@/shared/components/add-listing/PhoneInputField';
import PriceToggleField from '@/shared/components/add-listing/PriceToggleField';
import SectionTitle from '@/shared/components/add-listing/SectionTitle';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';
import { toWesternDigits } from '@/shared/utils/arabicNumerals';
import { latinDigits } from '@/shared/utils/latinDigits';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { OfficePlanQuotaSelector } from './OfficePlanQuotaSelector';
import type { OfficeAddListing } from './useOfficeAddListing';

/**
 * السعر والتفاصيل (Figma 4494:141833 / 4494:142107): the price, the income
 * on a sale, the phone, the type's notes, the details and the plan cards.
 */
export default function OfficePriceDetailsSection({
  office,
}: {
  office: OfficeAddListing;
}) {
  const {
    listingType,
    showPrice,
    price,
    monthlyRent,
    showIncome,
    propertyIncome,
    phoneNumber,
    additionalExpenses,
    rentConditions,
    allocationState,
    adDetails,
    updateField,
  } = useListingStore();
  const isRent = listingType === 'rent';
  const priceLabel = isRent ? t('discover.addListing.monthlyRent') : t('discover.price');
  const priceValue = isRent ? monthlyRent : price;
  const setPrice = (text: string) =>
    updateField(isRent ? 'monthlyRent' : 'price', toWesternDigits(text));

  return (
    <View className="w-full" style={{ gap: 16 }} testID="price-details-section">
      <SectionTitle>{t('discover.addListing.priceDetails')}</SectionTitle>

      {office.priceRequired ? (
        // A sale or rent ad always states its price: no switch (Ministry of
        // Commerce rule), the field as Figma shows it switched on
        <FormField label={priceLabel} required>
          <View className={INPUT_BOX_CLASS}>
            <BoxTextInput
              testID="input-price"
              placeholder={t('officeApp.inKwd')}
              keyboardType="numeric"
              value={priceValue}
              onChangeText={(text) => (setPrice)(latinDigits(text))}
            />
          </View>
        </FormField>
      ) : (
        <PriceToggleField
          label={priceLabel}
          testID="toggle-price"
          showPrice={showPrice}
          onTogglePrice={(val) => updateField('showPrice', val)}
          price={priceValue}
          onChangePrice={setPrice}
          required
        />
      )}

      {listingType === 'sell' && (
        <PriceToggleField
          label={t('activity.favorites.income')}
          testID="toggle-income"
          showPrice={showIncome}
          onTogglePrice={(val) => updateField('showIncome', val)}
          price={propertyIncome}
          onChangePrice={(text) => updateField('propertyIncome', text)}
          required
        />
      )}

      <FormField label={t('officeApp.phone')} required>
        <PhoneInputField
          testID="input-phone"
          value={phoneNumber}
          onChangeText={(text) => updateField('phoneNumber', text)}
        />
      </FormField>

      {isRent && (
        <>
          <TextAreaField
            label={t('discover.addListing.extraCosts')}
            testID="input-additional-expenses"
            placeholder={t('discover.addListing.extraCostsPlaceholder')}
            value={additionalExpenses}
            onChangeText={(text) => updateField('additionalExpenses', text)}
          />
          <TextAreaField
            label={t('discover.addListing.rentTerms')}
            testID="input-rent-conditions"
            placeholder={t('discover.addListing.rentTermsPlaceholder')}
            value={rentConditions}
            onChangeText={(text) => updateField('rentConditions', text)}
          />
        </>
      )}
      {listingType === 'exchange' && (
        <TextAreaField
          label={t('discover.addListing.allocation')}
          testID="input-allocation"
          placeholder={t('discover.addListing.allocationPlaceholder')}
          value={allocationState}
          onChangeText={(text) => updateField('allocationState', text)}
        />
      )}

      <TextAreaField
        label={t('discover.addListing.details')}
        required
        testID="input-description"
        placeholder={t('discover.addListing.detailsPlaceholder')}
        value={adDetails}
        onChangeText={(text) => updateField('adDetails', text)}
      />

      {/* The office's real wallet (QA: no hardcoded counts) */}
      <OfficePlanQuotaSelector
        selectedPlan={office.selectedPlan}
        onSelectPlan={office.setSelectedPlan}
        featuredQuota={office.featuredQuota}
        normalQuota={office.normalQuota}
      />
      {!office.isWalletLoading && office.totalQuota === 0 && (
        <Text
          className="text-left font-cairo-medium text-xs text-[#D12121]"
          style={TEXT_DIR}
        >
          {t('officeApp.noAdsLeft')}
        </Text>
      )}
    </View>
  );
}
