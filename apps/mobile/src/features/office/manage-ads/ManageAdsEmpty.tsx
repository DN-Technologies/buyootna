import { Image } from 'expo-image';
import { Text, TouchableOpacity, View } from 'react-native';

/**
 * «ابدأ بنشر أول عقار» (Figma 11120:178533 with no package, 11120:178549
 * with one): the settings show once the office has an ad.
 */
export default function ManageAdsEmpty({
  hasPackage,
  onAdd,
  onBrowsePlans,
}: {
  hasPackage: boolean;
  onAdd: () => void;
  onBrowsePlans: () => void;
}) {
  return (
    <View
      testID="manage-ads-empty"
      className="flex-1 items-center justify-center gap-4 px-5 pb-24"
    >
      <View className={`items-center gap-3 ${hasPackage ? 'w-[301px]' : 'w-full'}`}>
        <Image
          source={require('@/assets/icons/manage-ads/megaphone.svg')}
          style={{ width: 112, height: 77 }}
        />
        <View className="w-full items-center gap-2">
          <Text
            className="text-center font-cairo-bold text-[16px] text-[#111111]"
            style={{ writingDirection: 'rtl' }}
          >
            ابدأ بنشر أول عقار
          </Text>
          <Text
            className="text-center font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#6B6A6A]"
            style={{ writingDirection: 'rtl' }}
          >
            {hasPackage
              ? 'لديك باقة جاهزة للنشر، أضف أول إعلان لبدء الوصول للعملاء.'
              : 'قم بشراء باقة اعلانات وأنشئ إعلانك الأول لبدء استقبال العملاء وإدارة عقاراتك بسهولة.'}
          </Text>
        </View>
      </View>
      <View className="w-full gap-3">
        <TouchableOpacity
          testID="manage-ads-empty-action"
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={hasPackage ? onAdd : onBrowsePlans}
          className="h-11 w-full items-center justify-center rounded-[24px] bg-[#15304D] px-5"
        >
          <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-white">
            {hasPackage ? 'إضافة إعلان' : 'استعرض الباقات'}
          </Text>
        </TouchableOpacity>
        <Text
          className="text-center font-cairo-medium text-[12px] leading-[18px] text-[#A0A0A0]"
          style={{ writingDirection: 'rtl' }}
        >
          ستظهر الاعدادات بعد إضافة أول اعلان
        </Text>
      </View>
    </View>
  );
}
