import { Feather } from '@expo/vector-icons';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import {
  SafeAreaView,
  useSafeAreaInsets,
} from 'react-native-safe-area-context';

import SharedPropertyInfo from '@/app/(individual)/add-listing/SharedPropertyInfo';
import ImageUploadZone from '@/shared/components/add-listing/ImageUploadZone';
import ListingTypeRadios from '@/shared/components/add-listing/ListingTypeRadios';
import { t } from '@/shared/i18n';
import { useListingStore } from '@/shared/store/useListingStore';
import { BACK_CHEVRON } from '@/shared/utils/rtlText';

import OfficePriceDetailsSection from './OfficePriceDetailsSection';
import { useOfficeAddListing } from './useOfficeAddListing';

/**
 * The office's إضافة إعلان (Figma 4494:141944, 4494:141833, 4494:142107):
 * نوع الإعلان, معلومات العقار, السعر والتفاصيل and الصور, drawn with the
 * same pieces as a person's ad, then «معاينة الاعلان».
 */
export default function OfficeAddListingScreen() {
  const office = useOfficeAddListing();
  const insets = useSafeAreaInsets();
  const listingType = useListingStore((s) => s.listingType);
  const setListingType = useListingStore((s) => s.setListingType);

  return (
    <SafeAreaView className="flex-1 bg-white" testID="office-add-screen">
      <KeyboardAvoidingView
        className="flex-1"
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
      >
        {/* Back, then the title (Figma: no other button) */}
        <View className="h-[52px] flex-row items-center justify-between px-4">
          <TouchableOpacity
            testID="top-back-button"
            accessibilityLabel={t('common.back')}
            onPress={office.goBack}
            className="h-8 w-8 items-center justify-center rounded-full"
            activeOpacity={0.7}
          >
            <Feather name={BACK_CHEVRON} size={22} color="#111111" />
          </TouchableOpacity>
          <Text className="font-cairo-semibold text-lg text-[#111111]">
            {t('more.balance.addAd')}
          </Text>
          <View className="w-8" />
        </View>

        <ScrollView
          className="flex-1"
          showsVerticalScrollIndicator={false}
          keyboardShouldPersistTaps="handled"
          contentContainerStyle={{ paddingBottom: 150 }}
        >
          <View className="px-4 pt-3" style={{ gap: 24 }} testID="office-add-form">
            <ListingTypeRadios value={listingType} onChange={setListingType} />
            <SharedPropertyInfo />
            <OfficePriceDetailsSection office={office} />
            <ImageUploadZone />
          </View>
        </ScrollView>

        <View
          className="absolute bottom-0 w-full bg-white px-4 pt-3"
          style={{ paddingBottom: Math.max(insets.bottom, 16) }}
        >
          <TouchableOpacity
            testID="button-preview-ad"
            activeOpacity={0.85}
            onPress={office.handlePreviewAd}
            disabled={!office.isFormValid}
            className={`h-12 w-full items-center justify-center rounded-full ${
              office.isFormValid ? 'bg-[#15304D]' : 'bg-[#A6A6A6]'
            }`}
          >
            <Text className="font-cairo-semibold text-sm text-white">
              {t('discover.addListing.preview')}
            </Text>
          </TouchableOpacity>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
