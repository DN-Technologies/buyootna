import { Text, View } from 'react-native';

import FormField, {
  BoxTextInput,
  INPUT_BOX_CLASS,
  TextAreaField,
} from '@/shared/components/add-listing/FormField';
import PhoneInputField from '@/shared/components/add-listing/PhoneInputField';
import PriceToggleField from '@/shared/components/add-listing/PriceToggleField';
import SectionTitle from '@/shared/components/add-listing/SectionTitle';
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
  const priceLabel = isRent ? 'الايجار الشهري' : 'السعر';
  const priceValue = isRent ? monthlyRent : price;
  const setPrice = (text: string) =>
    updateField(isRent ? 'monthlyRent' : 'price', toWesternDigits(text));

  return (
    <View className="w-full" style={{ gap: 16 }} testID="price-details-section">
      <SectionTitle>السعر والتفاصيل</SectionTitle>

      {office.priceRequired ? (
        // A sale or rent ad always states its price: no switch (Ministry of
        // Commerce rule), the field as Figma shows it switched on
        <FormField label={priceLabel} required>
          <View className={INPUT_BOX_CLASS}>
            <BoxTextInput
              testID="input-price"
              placeholder="بالدينار الكويتي"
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
          label="مدخول العقار"
          testID="toggle-income"
          showPrice={showIncome}
          onTogglePrice={(val) => updateField('showIncome', val)}
          price={propertyIncome}
          onChangePrice={(text) => updateField('propertyIncome', text)}
          required
        />
      )}

      <FormField label="رقم الهاتف" required>
        <PhoneInputField
          testID="input-phone"
          value={phoneNumber}
          onChangeText={(text) => updateField('phoneNumber', text)}
        />
      </FormField>

      {isRent && (
        <>
          <TextAreaField
            label="المصاريف الاضافية"
            testID="input-additional-expenses"
            placeholder="اكتب المصاريف الاضافية ان وجدت.."
            value={additionalExpenses}
            onChangeText={(text) => updateField('additionalExpenses', text)}
          />
          <TextAreaField
            label="شروط الايجار"
            testID="input-rent-conditions"
            placeholder="اكتب متطلبات وشروط الايجار ان وجد.."
            value={rentConditions}
            onChangeText={(text) => updateField('rentConditions', text)}
          />
        </>
      )}
      {listingType === 'exchange' && (
        <TextAreaField
          label="حالة التخصيص"
          testID="input-allocation"
          placeholder="اكتب حالة التخصيص ان وجدت.."
          value={allocationState}
          onChangeText={(text) => updateField('allocationState', text)}
        />
      )}

      <TextAreaField
        label="تفاصيل الاعلان"
        required
        testID="input-description"
        placeholder="اكتب نبذة عن الاعلان لاقناع العملاء..."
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
          لا توجد إعلانات متبقية في باقتك، يرجى شراء باقة إعلانية لنشر عقار جديد.
        </Text>
      )}
    </View>
  );
}
