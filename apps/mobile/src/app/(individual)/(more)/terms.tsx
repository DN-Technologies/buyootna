import { Feather } from '@expo/vector-icons';
import { useRouter } from 'expo-router';
import { ScrollView, Text, TouchableOpacity, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { t } from '@/shared/i18n';
import { BACK_CHEVRON, CONTENT_TEXT } from '@/shared/utils/rtlText';

const BulletItem = ({ text }: { text: string }) => (
  <View className="mb-2 flex-row items-start justify-end">
    <View className="mt-2 h-1.5 w-1.5 rounded-full bg-[#15304D]" />
    <Text
      className="ml-2 flex-1 font-cairo text-[14px] leading-[22px] text-[#333333]"
      style={CONTENT_TEXT}
    >
      {text}
    </Text>
  </View>
);

const SectionHeader = ({ text }: { text: string }) => (
  <Text
    className="mb-3 mt-6 font-cairo-bold text-base text-[#111111]"
    style={CONTENT_TEXT}
  >
    {text}
  </Text>
);

const SubSectionHeader = ({ text }: { text: string }) => (
  <Text
    className="mb-2 mt-3 font-cairo-semibold text-sm text-[#111111]"
    style={CONTENT_TEXT}
  >
    {text}
  </Text>
);

const Paragraph = ({ text }: { text: string }) => (
  <Text
    className="mb-4 font-cairo text-[14px] leading-[22px] text-[#333333]"
    style={CONTENT_TEXT}
  >
    {text}
  </Text>
);

export default function TermsAndConditionsScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('more.menu.terms')}
        </Text>
        <View className="w-8" />
      </View>

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{
          paddingHorizontal: 24,
          paddingTop: 20,
          paddingBottom: 40,
        }}
      >
        <Paragraph text={t('legal.terms.intro.p1')} />
        <Paragraph text={t('legal.terms.intro.p2')} />
        <Paragraph text={t('legal.terms.intro.p3')} />

        <SectionHeader text={t('legal.terms.acceptance.title')} />
        <Paragraph text={t('legal.terms.acceptance.p1')} />

        <SectionHeader text={t('legal.terms.accounts.title')} />
        <Paragraph text={t('legal.terms.accounts.p1')} />
        <SubSectionHeader text={t('legal.terms.accounts.p2')} />
        <Paragraph text={t('legal.terms.accounts.p3')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.accounts.p4')} />
          <BulletItem text={t('legal.terms.accounts.p5')} />
          <BulletItem text={t('legal.terms.accounts.p6')} />
        </View>
        <Paragraph text={t('legal.terms.accounts.p7')} />
        <SubSectionHeader text={t('legal.terms.accounts.p8')} />
        <Paragraph text={t('legal.terms.accounts.p9')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.accounts.p10')} />
          <BulletItem text={t('legal.terms.accounts.p11')} />
          <BulletItem text={t('legal.terms.accounts.p12')} />
          <BulletItem text={t('legal.terms.accounts.p13')} />
          <BulletItem text={t('legal.terms.accounts.p14')} />
          <BulletItem text={t('legal.terms.accounts.p15')} />
          <BulletItem text={t('legal.terms.accounts.p16')} />
          <BulletItem text={t('legal.terms.accounts.p17')} />
          <BulletItem text={t('legal.terms.accounts.p18')} />
        </View>
        <Paragraph text={t('legal.terms.accounts.p19')} />
        <SubSectionHeader text={t('legal.terms.accounts.p20')} />
        <Paragraph text={t('legal.terms.accounts.p21')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.accounts.p22')} />
          <BulletItem text={t('legal.terms.accounts.p23')} />
          <BulletItem text={t('legal.terms.accounts.p24')} />
          <BulletItem text={t('legal.terms.accounts.p25')} />
        </View>
        <Paragraph text={t('legal.terms.accounts.p26')} />

        <SectionHeader text={t('legal.terms.use.title')} />
        <Paragraph text={t('legal.terms.use.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.use.p2')} />
          <BulletItem text={t('legal.terms.use.p3')} />
          <BulletItem text={t('legal.terms.use.p4')} />
          <BulletItem text={t('legal.terms.use.p5')} />
        </View>
        <Paragraph text={t('legal.terms.use.p6')} />

        <SectionHeader text={t('legal.terms.zeroTolerance.title')} />
        <Paragraph text={t('legal.terms.zeroTolerance.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.zeroTolerance.p2')} />
          <BulletItem text={t('legal.terms.zeroTolerance.p3')} />
          <BulletItem text={t('legal.terms.zeroTolerance.p4')} />
        </View>

        <SectionHeader text={t('legal.terms.content.title')} />
        <Paragraph text={t('legal.terms.content.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.content.p2')} />
          <BulletItem text={t('legal.terms.content.p3')} />
          <BulletItem text={t('legal.terms.content.p4')} />
          <BulletItem text={t('legal.terms.content.p5')} />
          <BulletItem text={t('legal.terms.content.p6')} />
          <BulletItem text={t('legal.terms.content.p7')} />
        </View>

        <SectionHeader text={t('legal.terms.liability.title')} />
        <Paragraph text={t('legal.terms.liability.p1')} />
        <Paragraph text={t('legal.terms.liability.p2')} />
        <Paragraph text={t('legal.terms.liability.p3')} />
        <Paragraph text={t('legal.terms.liability.p4')} />

        <SectionHeader text={t('legal.terms.closure.title')} />
        <Paragraph text={t('legal.terms.closure.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.closure.p2')} />
          <BulletItem text={t('legal.terms.closure.p3')} />
          <BulletItem text={t('legal.terms.closure.p4')} />
          <BulletItem text={t('legal.terms.closure.p5')} />
        </View>

        <SectionHeader text={t('legal.terms.payments.title')} />
        <Paragraph text={t('legal.terms.payments.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.payments.p2')} />
          <BulletItem text={t('legal.terms.payments.p3')} />
          <BulletItem text={t('legal.terms.payments.p4')} />
          <BulletItem text={t('legal.terms.payments.p5')} />
        </View>

        <SectionHeader text={t('legal.terms.refunds.title')} />
        <SubSectionHeader text={t('legal.terms.refunds.p1')} />
        <Paragraph text={t('legal.terms.refunds.p2')} />
        <SubSectionHeader text={t('legal.terms.refunds.p3')} />
        <Paragraph text={t('legal.terms.refunds.p4')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.refunds.p5')} />
          <BulletItem text={t('legal.terms.refunds.p6')} />
          <BulletItem text={t('legal.terms.refunds.p7')} />
          <BulletItem text={t('legal.terms.refunds.p8')} />
          <BulletItem text={t('legal.terms.refunds.p9')} />
        </View>
        <SubSectionHeader text={t('legal.terms.refunds.p10')} />
        <Paragraph text={t('legal.terms.refunds.p11')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.refunds.p12')} />
          <BulletItem text={t('legal.terms.refunds.p13')} />
          <BulletItem text={t('legal.terms.refunds.p14')} />
          <BulletItem text={t('legal.terms.refunds.p15')} />
        </View>
        <SubSectionHeader text={t('legal.terms.refunds.p16')} />
        <Paragraph text={t('legal.terms.refunds.p17')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.refunds.p18')} />
          <BulletItem text={t('legal.terms.refunds.p19')} />
        </View>
        <Paragraph text={t('legal.terms.refunds.p20')} />
        <SubSectionHeader text={t('legal.terms.refunds.p21')} />
        <Paragraph text={t('legal.terms.refunds.p22')} />
        <SubSectionHeader text={t('legal.terms.refunds.p23')} />
        <Paragraph text={t('legal.terms.refunds.p24')} />
        <SubSectionHeader text={t('legal.terms.refunds.p25')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.refunds.p26')} />
          <BulletItem text={t('legal.terms.refunds.p27')} />
          <BulletItem text={t('legal.terms.refunds.p28')} />
          <BulletItem text={t('legal.terms.refunds.p29')} />
        </View>

        <SectionHeader text={t('legal.terms.changes.title')} />
        <Paragraph text={t('legal.terms.changes.p1')} />

        <SectionHeader text={t('legal.terms.law.title')} />
        <Paragraph text={t('legal.terms.law.p1')} />

        <SectionHeader text={t('legal.terms.contact.title')} />
        <Paragraph text={t('legal.terms.contact.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.terms.contact.p2')} />
          <BulletItem text={t('legal.terms.contact.p3')} />
          <BulletItem text={t('legal.terms.contact.p4')} />
        </View>
      </ScrollView>
    </SafeAreaView>
  );
}
