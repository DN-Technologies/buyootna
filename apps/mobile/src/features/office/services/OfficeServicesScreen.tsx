import { Feather } from '@expo/vector-icons';
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShowEyeIcon } from '@/assets/icons/activity';
import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import CompanySubmitButton from '@/features/company/components/CompanySubmitButton';
import HeaderOptionsMenu from '@/features/company/components/HeaderOptionsMenu';
import ServiceSwitch from '@/features/company/components/services/ServiceSwitch';
import ManageEmptyState from '@/features/office/components/ManageEmptyState';
import {
  ManageAdsActionRow,
  ManageAdsSection,
} from '@/features/office/manage-ads/ManageAdsRows';
import type { OfficeService } from '@/shared/api/office.service';
import { t } from '@/shared/i18n';
import { presentSheet } from '@/shared/utils/presentSheet';
import { CONTENT_TEXT, TEXT_DIR } from '@/shared/utils/rtlText';

import { activeServicesLabel, officeServiceIcon } from './officeServices.utils';
import ServiceConfirmSheet from './ServiceConfirmSheet';
import ServiceLoadState from './ServiceLoadState';
import { useOfficeServices } from './useOfficeServices';

function ServiceCard({
  service,
  disabled,
  onToggle,
  onManage,
}: {
  service: OfficeService;
  disabled: boolean;
  onToggle: (visible: boolean) => void;
  onManage: () => void;
}) {
  return (
    <View
      testID={`office-service-${service.id}`}
      className="gap-3 rounded-[6px] border-[0.5px] border-[#ECECEC] bg-white p-4"
    >
      <View className="flex-row items-center justify-between">
        <View className="h-10 w-10 items-center justify-center rounded-full bg-[#15304D]">
          <Image source={officeServiceIcon(service.type)} style={{ width: 20, height: 20 }} />
        </View>
        <ServiceSwitch
          large
          testID={`office-service-switch-${service.id}`}
          accessibilityLabel={t('officeApp.services.visibility', { name: service.title })}
          value={!service.isHidden}
          disabled={disabled}
          onValueChange={onToggle}
        />
      </View>
      <View className="gap-1">
        <Text className="font-cairo-bold text-[14px] leading-[21px] text-[#111111]" style={TEXT_DIR}>
          {service.title}
        </Text>
        <Text className="font-cairo-medium text-[12px] leading-[17px] text-[#6B6A6A]" style={CONTENT_TEXT}>
          {service.description}
        </Text>
      </View>
      <TouchableOpacity
        testID={`office-service-manage-${service.id}`}
        accessibilityRole="button"
        activeOpacity={0.7}
        onPress={onManage}
        className="self-start px-1 py-1.5"
      >
        <Text className="font-cairo-semibold text-[14px] leading-[21px] tracking-[0.28px] text-[#15304D]">
          {t('officeApp.manageServiceAlt')}
        </Text>
      </TouchableOpacity>
    </View>
  );
}

/**
 * «ادارة الخدمات», from the office's المزيد › الخدمات (Figma 11120:179704,
 * empty 11120:180050).
 */
export default function OfficeServicesScreen() {
  const router = useRouter();
  const { services, error, refetch, busy, ...change } = useOfficeServices();
  const [menuOpen, setMenuOpen] = useState(false);
  const hideRef = useRef<BottomSheetModal>(null);
  const deleteRef = useRef<BottomSheetModal>(null);

  const add = () => router.push('/(office)/(more)/office-new-service');
  const active = services?.filter((s) => !s.isHidden).length ?? 0;
  const hasAny = !!services?.length;

  // ⋮ and «اجراءات اضافية» offer the same two
  const visibility =
    active > 0
      ? { label: t('officeApp.services.hideAll'), onPress: () => presentSheet(hideRef) }
      : {
          label: t('officeApp.services.showAll'),
          onPress: () => void change.setAllHidden(false),
        };
  const askDeleteAll = () => presentSheet(deleteRef);

  return (
    <SafeAreaView className="flex-1 bg-white">
      <CompanyFormHeader
        title={t('officeApp.services.title')}
        onBack={() => router.back()}
        trailing={
          hasAny ? (
            <TouchableOpacity
              testID="office-services-menu-button"
              accessibilityRole="button"
              accessibilityLabel={t('common.options')}
              activeOpacity={0.7}
              onPress={() => setMenuOpen(true)}
              className="h-8 w-8 items-center justify-center rounded-full"
            >
              <Feather name="more-vertical" size={20} color="#111111" />
            </TouchableOpacity>
          ) : undefined
        }
      />

      {!services ? (
        <ServiceLoadState failed={!!error} onRetry={() => void refetch()} />
      ) : !hasAny ? (
        <ManageEmptyState
          testID="office-services-empty"
          icon={require('@/assets/icons/services/empty-services.svg')}
          title={t('officeApp.services.emptyTitle')}
          text={t('officeApp.services.emptyBody')}
          action={t('officeApp.addService')}
          onAction={add}
          hint={t('officeApp.services.settingsAfter')}
        />
      ) : (
        <>
          <ScrollView
            className="flex-1"
            showsVerticalScrollIndicator={false}
            contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 8, paddingBottom: 24, gap: 24 }}
          >
            <View className="gap-2">
              <Text
                testID="office-services-count"
                className="font-cairo-medium text-[12px] leading-[24px] text-[#6B6A6A]"
                style={TEXT_DIR}
              >
                {activeServicesLabel(active)}
              </Text>
              {services.map((service) => (
                <ServiceCard
                  key={service.id}
                  service={service}
                  disabled={busy}
                  onToggle={(visible) =>
                    void change.update(service.id, { isHidden: !visible })
                  }
                  onManage={() =>
                    router.push(
                      `/(office)/(more)/office-service/${service.id}` as never,
                    )
                  }
                />
              ))}
            </View>

            <ManageAdsSection title={t('officeApp.moreActions')}>
              <View>
                <ManageAdsActionRow
                  testID="office-services-visibility"
                  title={visibility.label}
                  icon={
                    active > 0 ? (
                      <Image
                        source={require('@/assets/icons/manage-ads/hide.svg')}
                        style={{ width: 16, height: 16 }}
                      />
                    ) : (
                      <ShowEyeIcon size={16} color="#111111" />
                    )
                  }
                  disabled={busy}
                  onPress={visibility.onPress}
                />
                <ManageAdsActionRow
                  testID="office-services-delete-all"
                  title={t('officeApp.deleteAll')}
                  danger
                  icon={
                    <Image
                      source={require('@/assets/icons/manage-ads/trash.svg')}
                      style={{ width: 16, height: 16 }}
                    />
                  }
                  disabled={busy}
                  onPress={askDeleteAll}
                />
              </View>
            </ManageAdsSection>
          </ScrollView>
          <View className="bg-white px-4 py-3">
            <CompanySubmitButton label={t('officeApp.addService')} disabled={false} onPress={add} />
          </View>
        </>
      )}

      <HeaderOptionsMenu
        testID="office-services-menu"
        visible={menuOpen}
        onClose={() => setMenuOpen(false)}
        options={[
          { ...visibility, testID: 'office-services-menu-visibility' },
          {
            label: t('officeApp.deleteAll'),
            onPress: askDeleteAll,
            testID: 'office-services-menu-delete',
            danger: true,
          },
        ]}
      />
      <ServiceConfirmSheet
        ref={hideRef}
        confirm={{ kind: 'hideAll' }}
        onConfirm={() => void change.setAllHidden(true)}
      />
      <ServiceConfirmSheet
        ref={deleteRef}
        confirm={{ kind: 'deleteAll' }}
        onConfirm={() => void change.removeAll()}
      />
    </SafeAreaView>
  );
}
