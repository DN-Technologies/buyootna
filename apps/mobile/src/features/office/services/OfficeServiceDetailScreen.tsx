import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import ServiceSwitch from '@/features/company/components/services/ServiceSwitch';
import { t } from '@/shared/i18n';
import { presentSheet } from '@/shared/utils/presentSheet';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import ServiceConfirmSheet from './ServiceConfirmSheet';
import { ServiceTextFields, ServiceTypeLocked } from './ServiceFields';
import ServiceLoadState from './ServiceLoadState';
import { useOfficeServices } from './useOfficeServices';

/** «ادارة الخدمة»: one service (Figma 11120:179919). */
export default function OfficeServiceDetailScreen() {
  const router = useRouter();
  const { id } = useLocalSearchParams<{ id: string }>();
  const { services, error, refetch, busy, update, remove } = useOfficeServices();
  const deleteRef = useRef<BottomSheetModal>(null);
  const service = services?.find((s) => s.id === id);

  if (!service) {
    return (
      <SafeAreaView className="flex-1 bg-white">
        <CompanyFormHeader title={t('officeApp.manageServiceAlt')} onBack={() => router.back()} />
        {services ? null : (
          <ServiceLoadState failed={!!error} onRetry={() => void refetch()} />
        )}
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView className="flex-1 bg-white">
      <CompanyFormHeader title={t('officeApp.services.titled', { name: service.title })} onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 24, gap: 20 }}>
        <View className="flex-row items-center gap-3 rounded-[8px] bg-[#F5F7F9] p-3">
          <View className="flex-1 gap-1">
            <Text className="font-cairo-medium text-[14px] leading-[21px] text-[#111111]" style={TEXT_DIR}>
              {t('officeApp.services.visibilityTitle')}
            </Text>
            <Text className="font-cairo-medium text-[12px] leading-[18px] text-[#6B6A6A]" style={TEXT_DIR}>
              {t('officeApp.services.visibilityHint')}
            </Text>
          </View>
          <ServiceSwitch
            large
            testID="office-service-visible"
            accessibilityLabel={t('officeApp.services.visibilityTitle')}
            value={!service.isHidden}
            disabled={busy}
            onValueChange={(visible) => void update(service.id, { isHidden: !visible })}
          />
        </View>
        <ServiceTypeLocked type={service.type} />
        <ServiceTextFields title={service.title} description={service.description} />
      </ScrollView>

      {/* «تعديل» on the right, «حذف» on the left */}
      <View className="flex-row gap-2 bg-white px-4 py-3">
        <TouchableOpacity
          testID="office-service-edit"
          accessibilityRole="button"
          activeOpacity={0.8}
          onPress={() =>
            router.push(
              `/(office)/(more)/office-edit-service/${service.id}` as never,
            )
          }
          className="h-12 flex-1 items-center justify-center rounded-[24px] bg-[#15304D]"
        >
          <Text className="font-cairo-semibold text-[14px] tracking-[0.28px] text-white">{t('officeApp.edit')}</Text>
        </TouchableOpacity>
        <TouchableOpacity
          testID="office-service-delete"
          accessibilityRole="button"
          activeOpacity={0.8}
          disabled={busy}
          onPress={() => presentSheet(deleteRef)}
          className="h-12 flex-1 items-center justify-center rounded-[24px] border border-[#E2E8F0] bg-white"
        >
          <Text className="font-cairo-semibold text-[14px] tracking-[0.28px] text-[#9C1E28]">{t('officeApp.delete')}</Text>
        </TouchableOpacity>
      </View>

      <ServiceConfirmSheet
        ref={deleteRef}
        confirm={{ kind: 'delete', name: service.title }}
        onConfirm={async () => {
          if (await remove(service.id)) router.back();
        }}
      />
    </SafeAreaView>
  );
}
