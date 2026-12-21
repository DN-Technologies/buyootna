import { Feather } from '@expo/vector-icons';
import Constants from 'expo-constants';
import { useRouter } from 'expo-router';
import * as Updates from 'expo-updates';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { BuyootnaLogoDark, CompanyLogo } from '@/assets/icons';
import { useTabBarHeight } from '@/shared/hooks/device/useTabBarHeight';
import { t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';
import { BACK_CHEVRON, TEXT_DIR } from '@/shared/utils/rtlText';

const appVersion = Constants.expoConfig?.version;

// A quick on-device way to confirm an OTA update actually landed: these are
// static properties of the current launch, not a live check, so they always
// describe what's running right now.
const otaStatusLabel = Updates.isEmbeddedLaunch
  ? t('more.about.embeddedBuild')
  : `${t('more.about.otaUpdate')}${
      Updates.createdAt ? t('more.about.onDate', { date: latinDigits(Updates.createdAt.toLocaleString('ar-KW-u-nu-latn')) }) : ''
    }`;
const otaUpdateId = !Updates.isEmbeddedLaunch ? Updates.updateId : null;

// Baked in by scripts/release-ota.js from its required --message at publish
// time, so QA can read what an OTA update actually changed on-device
// instead of needing EAS dashboard/git access. Absent on the embedded
// build (never published via that script) and on any OTA build published
// before this was added.
const otaReleaseNote = !Updates.isEmbeddedLaunch
  ? process.env.EXPO_PUBLIC_OTA_RELEASE_NOTE
  : null;
const otaCommit = !Updates.isEmbeddedLaunch
  ? process.env.EXPO_PUBLIC_OTA_COMMIT
  : null;

export default function AboutScreen() {
  const router = useRouter();
  const { scrollContentBottomPadding } = useTabBarHeight();

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-5 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('more.menu.about')}
        </Text>
        <View className="w-8" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: scrollContentBottomPadding,
        }}
      >
        {/* --- Buyootna Section --- */}
        <View className="mb-6 items-center">
          <BuyootnaLogoDark width={180} height={45} />
        </View>

        <View className="mb-8 gap-5">
          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.intro')}
          </Text>

          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.vision')}
          </Text>

          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.mission')}
          </Text>
        </View>

        {/* --- Divider --- */}
        <View className="mb-6 items-center">
          <Text className="font-cairo-medium text-sm text-[#A0A0A0]">
            {t('more.madeBy')}
          </Text>
        </View>

        {/* --- Company Section --- */}
        <View className="mb-6 items-center">
          <CompanyLogo width={120} height={60} />
        </View>

        <View className="gap-5">
          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.companyFounded')}
          </Text>

          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.companyProducts')}
          </Text>

          <Text
            className="font-cairo text-sm leading-[20px] text-[#111111]"
            style={TEXT_DIR}
          >
            {t('more.about.companyGoal')}
          </Text>
        </View>

        {/* --- App Version --- */}
        {!!appVersion && (
          <View className="mt-8 items-center gap-1">
            <Text className="font-cairo-medium text-xs text-[#A0A0A0]">
              {t('more.about.version')} {appVersion}
            </Text>
            <Text className="font-cairo text-[10px] text-[#A0A0A0]">
              {otaStatusLabel}
            </Text>
            {!!otaUpdateId && (
              <Text className="font-cairo text-[10px] text-[#A0A0A0]">
                {t('more.about.updateId')} {otaUpdateId.slice(0, 8)}
                {otaCommit ? ` (${otaCommit})` : ''}
              </Text>
            )}
            {!!otaReleaseNote && (
              <Text className="mt-1 px-8 text-center font-cairo-medium text-[11px] text-[#15304D]">
                {otaReleaseNote}
              </Text>
            )}
          </View>
        )}
      </ScrollView>
    </SafeAreaView>
  );
}
