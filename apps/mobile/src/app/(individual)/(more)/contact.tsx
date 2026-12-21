import { Feather, FontAwesome } from '@expo/vector-icons';
import * as Clipboard from 'expo-clipboard';
import * as Haptics from 'expo-haptics';
import * as Linking from 'expo-linking';
import { useRouter } from 'expo-router';
import { useState } from 'react';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import Svg, { Path } from 'react-native-svg';

import { BuyootnaLogoDark } from '@/assets/icons';
import { t } from '@/shared/i18n';
import { openUrlThrottled } from '@/shared/utils/openUrl';
import { BACK_CHEVRON, TEXT_DIR } from '@/shared/utils/rtlText';

// Gmail multicolored logo component
const GmailIcon = ({ size = 24 }: { size?: number }) => (
  <Svg width={size} height={size * (18 / 24)} viewBox="0 0 24 18" fill="none">
    {/* Left leg: Blue */}
    <Path d="M0 2.5v13.5c0 1.1.9 2 2 2h3V4.5L0 2.5z" fill="#4285F4" />
    {/* Right leg: Green */}
    <Path d="M24 2.5v13.5c0 1.1-.9 2-2 2h-3V4.5l5-2z" fill="#34A853" />
    {/* V shape: Red */}
    <Path d="M19 4.5l-7 5-7-5v13h14V4.5z" fill="#EA4335" />
    {/* Top shoulders: Dark Red / Yellow */}
    <Path
      d="M2 1.5l10 7.5 10-7.5c-.6-.4-1.3-.5-2-.5H4c-.7 0-1.4.1-2 .5z"
      fill="#C5221F"
    />
  </Svg>
);

export default function ContactUsScreen() {
  const router = useRouter();
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  const showToast = (message: string) => {
    setToastMessage(message);
    setTimeout(() => {
      setToastMessage(null);
    }, 2000);
  };

  const copyToClipboard = async (text: string, label: string) => {
    try {
      await Clipboard.setStringAsync(text);
      await Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success);
      showToast(t('more.contact.copied', { label }));
    } catch (error) {
      console.log('Clipboard error:', error);
    }
  };

  const openWhatsApp = () => {
    openUrlThrottled('whatsapp://send?phone=96599507399').catch(() => {
      // Fallback to web link if app not installed
      Linking.openURL('https://wa.me/96599507399');
    });
  };

  const openDialer = () => {
    openUrlThrottled('tel:99507399');
  };

  const openEmail = () => {
    openUrlThrottled('mailto:buyootna@hotmail.com');
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('more.menu.contact')}
        </Text>
        <View className="w-8" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 24,
          paddingBottom: 40,
        }}
      >
        {/* Logo Section */}
        <View className="mb-6 items-center">
          <BuyootnaLogoDark width={180} height={45} />
        </View>

        {/* Intro text */}
        <Text
          className="mb-8 px-2 text-center font-cairo text-sm leading-[22px] text-[#333333]"
          style={TEXT_DIR}
        >
          {t('more.contact.intro')}
        </Text>

        {/* Subtitle */}
        <Text
          className="mb-4 font-cairo-semibold text-base text-[#111111]"
          style={TEXT_DIR}
        >
          {t('more.contact.info')}
        </Text>

        {/* Cards */}
        <View className="gap-4">
          {/* WhatsApp Card */}
          <TouchableOpacity
            onPress={openWhatsApp}
            activeOpacity={0.7}
            className="flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            }}
          >
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#4CD964]">
              <FontAwesome name="whatsapp" size={26} color="white" />
            </View>
            <View className="ml-4 flex-1 items-start justify-center">
              <Text className="font-cairo-semibold text-xs text-[#94A3B8]">
                {t('more.contact.whatsapp')}
              </Text>
              <Text className="mt-1 text-left font-cairo-semibold text-[15px] text-[#111111]">
                99507399
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => copyToClipboard('99507399', t('more.contact.whatsappNumber'))}
              className="rounded-xl border border-gray-100 bg-gray-50 p-2.5"
            >
              <Feather name="link-2" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </TouchableOpacity>

          {/* Support Number Card */}
          <TouchableOpacity
            onPress={openDialer}
            activeOpacity={0.7}
            className="flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            }}
          >
            <View className="h-12 w-12 items-center justify-center rounded-2xl bg-[#15304D]">
              <Feather name="phone" size={22} color="white" />
            </View>

            <View className="ml-4 flex-1 items-start justify-center">
              <Text className="font-cairo-semibold text-xs text-[#94A3B8]">
                {t('more.contact.supportNumber')}
              </Text>
              <Text className="mt-1 text-left font-cairo-semibold text-[15px] text-[#111111]">
                99507399
              </Text>
            </View>

            <TouchableOpacity
              onPress={() => copyToClipboard('99507399', t('more.contact.supportNumber'))}
              className="rounded-xl border border-gray-100 bg-gray-50 p-2.5"
            >
              <Feather name="link-2" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </TouchableOpacity>

          {/* Email Card */}
          <TouchableOpacity
            onPress={openEmail}
            activeOpacity={0.7}
            className="flex-row items-center justify-between rounded-2xl border border-gray-100 bg-white p-4 shadow-sm"
            style={{
              shadowColor: '#000',
              shadowOffset: { width: 0, height: 1 },
              shadowOpacity: 0.05,
              shadowRadius: 2,
              elevation: 1,
            }}
          >
            <View
              className="h-12 w-12 items-center justify-center rounded-2xl border border-gray-100 bg-white"
              style={{
                shadowColor: '#000',
                shadowOffset: { width: 0, height: 1 },
                shadowOpacity: 0.03,
                shadowRadius: 1,
                elevation: 0.5,
              }}
            >
              <GmailIcon size={24} />
            </View>
            <View className="ml-4 flex-1 items-start justify-center">
              <Text className="font-cairo-semibold text-xs text-[#94A3B8]">
                {t('more.contact.email')}
              </Text>
              <Text className="mt-1 text-left font-cairo-semibold text-[15px] text-[#111111]">
                buyootna@hotmail.com
              </Text>
            </View>

            <TouchableOpacity
              onPress={() =>
                copyToClipboard('buyootna@hotmail.com', t('more.contact.emailLabel'))
              }
              className="rounded-xl border border-gray-100 bg-gray-50 p-2.5"
            >
              <Feather name="link-2" size={18} color="#94A3B8" />
            </TouchableOpacity>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Copy Toast feedback */}
      {toastMessage && (
        <View
          className="absolute bottom-10 left-6 right-6 items-center justify-center rounded-xl bg-[#15304D] py-3 shadow-lg"
          style={{ zIndex: 999 }}
        >
          <Text className="font-cairo-medium text-sm text-white">
            {toastMessage}
          </Text>
        </View>
      )}
    </SafeAreaView>
  );
}
