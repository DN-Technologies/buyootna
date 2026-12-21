import { Image } from 'expo-image';
import { router } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { PROVIDERS_FLAG } from '@/features/providers/api';
import AppLogo from '@/shared/components/ui/AppLogo';
import SelectionCard from '@/shared/components/ui/SelectionCard';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { getIdentityHomeRoute } from '@/shared/navigation/getIdentityHomeRoute';
import { MIRROR_IN_LTR } from '@/shared/utils/rtlText';
import { AccountType } from '@/types';

export default function AccountTypeSelectionScreen() {
  const [selectedType, setSelectedType] = useState<AccountType>(null);
  // «مقدم خدمة فردي»: only while the individual-providers flag is on
  const providersOn = useFeatureFlag(PROVIDERS_FLAG);

  const handleStartRegistration = () => {
    if (selectedType === 'individual') {
      router.push({
        pathname: '/(auth)/individual-auth',
        params: { mode: 'signup' },
      } as any);
    } else if (selectedType === 'company' || selectedType === 'office') {
      router.push({
        pathname: '/(auth)/business-auth',
        // A new company or office: the sign-up, not تسجيل الدخول (QA)
        params: { type: selectedType, mode: 'signup' },
      } as any);
    } else if (selectedType === 'provider' && providersOn) {
      // The phone and its code make the account, then the provider's steps
      router.push({
        pathname: '/(auth)/individual-auth',
        params: { mode: 'signup', as: 'provider' },
      } as any);
    }
  };

  // Back where the guest came from (e.g. المزيد); the guest home when this
  // is the first screen. A replace from here added one more copy of the
  // tabs on every visit, under the visible one (QA: «إنشاء حساب» then
  // «المتابعة كزائر», repeated)
  const continueAsGuest = () => {
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace(getIdentityHomeRoute(null));
    }
  };
  // The back arrow too: with nothing under this screen it opens the guest
  // home, never a dead tap (QA: after تسجيل خروج)
  const goBack = continueAsGuest;

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header Back Button */}
      <View className="px-6 pt-2">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={goBack}
          className="mr-auto p-2 -ml-2"
          testID="selection-back-button"
        >
          <Image
            source={require('@/assets/icons/arrow-back.svg')}
            style={{ width: 12, height: 16, ...MIRROR_IN_LTR }}
          />
        </TouchableOpacity>
      </View>

      <View className="flex-1 px-6 pb-6 pt-4">
        {/* Header Section */}
        <View className="mb-10 items-center">
          <AppLogo width={80} height={80} />

          <Text className="mb-2 mt-3 text-center font-cairo-bold text-2xl text-[#111]">
            اختر نوع حسابك للبدء
          </Text>
          <Text className="leading-2 text-center font-cairo-medium text-base text-[#6B6A6A]">
            حدد الطريقة التي تناسبك لاستخدام التطبيق، سواء كنت فرد تبحث أو تنشر
            إعلان.
          </Text>
        </View>

        {/* Selection Cards: they scroll when a fourth one shows */}
        <ScrollView className="flex-1" showsVerticalScrollIndicator={false}>
          <SelectionCard
            title="فرد"
            description="للأشخاص الراغبين في إضافة إعلان بيع أو إيجار أو بدل لعقاراتهم الخاص."
            type="individual"
            isSelected={selectedType === 'individual'}
            onPress={() => setSelectedType('individual')}
          />

          <SelectionCard
            title="شركة"
            description="للمكاتب الهندسية ومحلات المقاولات التي تقدم خدمات تصميم وتنفيذ وتسويق."
            type="company"
            isSelected={selectedType === 'company'}
            onPress={() => setSelectedType('company')}
          />

          {/* Offices sign up again (owner), verified like a company */}
          <SelectionCard
            title="مكتب عقاري"
            description="للمكاتب العقارية والوسطاء الذين ينشرون إعلانات بيع أو إيجار أو بدل لعقارات عملائهم."
            type="office"
            isSelected={selectedType === 'office'}
            onPress={() => setSelectedType('office')}
          />

          {providersOn && (
            <SelectionCard
              testID="selection-provider"
              title="مقدم خدمة فردي"
              description="للفنيين والحرفيين المستقلين (كهربائي، سباك، نجار وغيرها)"
              type="provider"
              isSelected={selectedType === 'provider'}
              onPress={() => setSelectedType('provider')}
            />
          )}
        </ScrollView>

        {/* Action Button */}
        <TouchableOpacity
          activeOpacity={0.8}
          disabled={!selectedType}
          onPress={handleStartRegistration}
          className={`h-[48px] w-full items-center justify-center rounded-3xl ${
            selectedType ? 'bg-[#15304D]' : 'bg-[#A6A6A6]'
          }`}
        >
          <Text
            className={`font-cairo-semibold text-[14px] leading-[24px] ${
              selectedType ? 'text-white' : 'text-gray-500'
            }`}
          >
            بدء التسجيل
          </Text>
        </TouchableOpacity>
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={continueAsGuest}
          className="mt-2 w-full items-center justify-center py-4"
        >
          <Text className="font-cairo-bold text-base text-[#6B6A6A] underline">
            تخطي والمتابعة كزائر
          </Text>
        </TouchableOpacity>
      </View>
    </SafeAreaView>
  );
}
