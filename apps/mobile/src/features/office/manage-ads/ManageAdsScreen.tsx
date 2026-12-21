import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import { useRef } from 'react';
import { ActivityIndicator, ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { ShowEyeIcon } from '@/assets/icons/activity';
import ActivitySuccessToast from '@/features/individual/components/activity/ActivitySuccessToast';
import { useActivityToast } from '@/features/individual/hooks/useActivityToast';
import { useOfficeStartNewAd } from '@/features/office/components/add/useOfficeStartNewAd';
import OfficeConfirmSheet, {
  type OfficeConfirm,
  type OfficeConfirmSheetHandle,
} from '@/features/office/properties/components/OfficeConfirmSheet';
import type { BulkAction } from '@/features/office/properties/officeProperties.service';
import {
  useOfficeBulkActions,
  useOfficeProperties,
} from '@/features/office/properties/useOfficeProperties';
import ContentContainer from '@/shared/components/ui/ContentContainer';
import { t } from '@/shared/i18n';
import { MIRROR_IN_RTL, TEXT_DIR } from '@/shared/utils/rtlText';

import ManageAdsEmpty from './ManageAdsEmpty';
import {
  ManageAdsActionRow,
  ManageAdsSection,
  ManageAdsSwitchRow,
} from './ManageAdsRows';
import { useOfficeAdSettings } from './useOfficeAdSettings';

/**
 * «ادارة الاعلانات», from المزيد › الاعلانات (Figma 11120:178447). The
 * design's «السماح بالتواصل عبر واتساب» isn't here: offices are never
 * reached by WhatsApp (see canUseWhatsapp), so it would change nothing.
 */
export default function ManageAdsScreen() {
  const router = useRouter();
  const data = useOfficeProperties();
  const bulk = useOfficeBulkActions();
  const ads = useOfficeAdSettings();
  const newAd = useOfficeStartNewAd();
  const { triggerToast, ...toast } = useActivityToast();
  const confirmSheet = useRef<OfficeConfirmSheetHandle>(null);

  const shownIds = data.ads.filter((ad) => !ad.isHidden).map((ad) => ad.id);
  const hiddenIds = data.ads.filter((ad) => ad.isHidden).map((ad) => ad.id);
  const everPublished = data.ads.length + data.archived.length > 0;
  const billing = data.dashboard?.billing;
  const hasPackage =
    !!billing && (billing.adsRemaining > 0 || billing.freeAdsRemaining > 0);

  const ask = (
    confirm: OfficeConfirm,
    ids: string[],
    action: BulkAction,
    done: string,
  ) =>
    confirmSheet.current?.confirm(confirm, async () => {
      if (await bulk.run(action, ids)) triggerToast(done);
    });

  const { settings } = ads;
  const renderBody = () => {
    if (data.error || ads.error) {
      return (
        <View className="flex-1 items-center justify-center gap-4 px-5 pb-24">
          <Text
            className="text-center font-cairo-medium text-[14px] text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {t('officeApp.manage.loadFailed')}
          </Text>
          <TouchableOpacity
            testID="manage-ads-retry"
            accessibilityRole="button"
            onPress={() => {
              void data.refetch();
              void ads.refetch();
            }}
            className="h-11 items-center justify-center rounded-[24px] bg-[#15304D] px-8"
          >
            <Text className="font-cairo-semibold text-[14px] text-white">
              {t('common.retry')}
            </Text>
          </TouchableOpacity>
        </View>
      );
    }
    // The dashboard says which empty state: wait for it before choosing
    if (data.isLoading || !settings || (!everPublished && data.isDashboardLoading)) {
      return (
        <View testID="manage-ads-loading" className="flex-1 items-center justify-center pb-24">
          <ActivityIndicator color="#15304D" />
        </View>
      );
    }
    if (!everPublished) {
      return (
        <ManageAdsEmpty
          hasPackage={hasPackage}
          onAdd={newAd.start}
          onBrowsePlans={() => router.push('/plans')}
        />
      );
    }
    return (
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 12, paddingBottom: 40, gap: 24 }}
      >
        <ManageAdsSection title={t('officeApp.manage.contact')}>
          <ManageAdsSwitchRow
            testID="manage-ads-call"
            title={t('officeApp.manage.allowCalls')}
            value={settings.allowCall}
            onValueChange={(value) => ads.change('allowCall', value)}
          />
        </ManageAdsSection>

        <ManageAdsSection title={t('officeApp.manage.notifications')}>
          <ManageAdsSwitchRow
            testID="manage-ads-expiry"
            title={t('officeApp.manage.expiring')}
            value={settings.notifyExpiry}
            onValueChange={(value) => ads.change('notifyExpiry', value)}
          />
          <ManageAdsSwitchRow
            testID="manage-ads-messages"
            title={t('officeApp.manage.newMessages')}
            value={settings.notifyMessages}
            onValueChange={(value) => ads.change('notifyMessages', value)}
          />
        </ManageAdsSection>

        {data.ads.length > 0 && (
          <ManageAdsSection title={t('officeApp.moreActions')}>
            <View>
              {shownIds.length > 0 && (
                <ManageAdsActionRow
                  testID="manage-ads-hide-all"
                  title={t('officeApp.ads.hideAll')}
                  icon={
                    <Image
                      source={require('@/assets/icons/manage-ads/hide.svg')}
                      style={{ width: 16, height: 16 }}
                    />
                  }
                  disabled={bulk.isWorking}
                  onPress={() =>
                    ask({ kind: 'hideAll', scope: 'all' }, shownIds, 'hide', t('officeApp.ads.hidden'))
                  }
                />
              )}
              {hiddenIds.length > 0 && (
                <ManageAdsActionRow
                  testID="manage-ads-show-hidden"
                  title={t('officeApp.ads.showHidden')}
                  icon={<ShowEyeIcon size={16} color="#111111" />}
                  disabled={bulk.isWorking}
                  onPress={() =>
                    ask({ kind: 'showHidden' }, hiddenIds, 'show', t('officeApp.ads.shown'))
                  }
                />
              )}
              <ManageAdsActionRow
                testID="manage-ads-delete-all"
                title={t('officeApp.deleteAll')}
                danger
                icon={
                  <Image
                    source={require('@/assets/icons/manage-ads/trash.svg')}
                    style={{ width: 16, height: 16 }}
                  />
                }
                disabled={bulk.isWorking}
                onPress={() =>
                  ask(
                    { kind: 'deleteAll', scope: 'all' },
                    data.ads.map((ad) => ad.id),
                    'delete',
                    t('officeApp.ads.deleted'),
                  )
                }
              />
            </View>
          </ManageAdsSection>
        )}
      </ScrollView>
    );
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <ContentContainer className="flex-1">
        <View className="h-[52px] flex-row items-center justify-between px-4 py-1.5">
          <TouchableOpacity
            testID="manage-ads-back"
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={() => router.back()}
            className="h-8 w-8 items-center justify-center rounded-full"
          >
            <Image
              source={require('@/assets/icons/office-properties/header-back.svg')}
              style={{ width: 20, height: 20, ...MIRROR_IN_RTL }}
            />
          </TouchableOpacity>
          <Text className="flex-1 text-center font-cairo-semibold text-[18px] leading-[23px] text-[#111111]">
            {t('officeApp.manage.title')}
          </Text>
          <View className="w-8" />
        </View>
        {renderBody()}
      </ContentContainer>

      <OfficeConfirmSheet ref={confirmSheet} />
      {newAd.sheets}
      <ActivitySuccessToast
        visible={toast.showToast}
        message={toast.toastMessage}
        subtitle={toast.toastSubtitle}
        bottomOffset={24}
        fadeAnim={toast.fadeAnim}
        slideAnim={toast.slideAnim}
      />
    </SafeAreaView>
  );
}
