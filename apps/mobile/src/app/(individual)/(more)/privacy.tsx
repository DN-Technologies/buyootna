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
      className="ml-2 flex-1 font-cairo text-[14px] leading-[22px] text-[#6B6A6A]"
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
    className="mb-4 font-cairo text-[14px] leading-[22px] text-[#111111]"
    style={CONTENT_TEXT}
  >
    {text}
  </Text>
);

export default function PrivacyPolicyScreen() {
  const router = useRouter();

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between border-b border-gray-50 px-5 py-3">
        <TouchableOpacity onPress={() => router.back()} className="p-1">
          <Feather name={BACK_CHEVRON} size={24} color="#111111" />
        </TouchableOpacity>
        <Text className="font-cairo-semibold text-lg text-[#111111]">
          {t('auth.terms.privacyPolicy')}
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
        <Paragraph text={t('legal.privacy.intro.p1')} />

        {/* Section 1 */}
        <SectionHeader text={t('legal.privacy.collection.title')} />

        <SubSectionHeader text={t('legal.privacy.collection.p1')} />
        <Paragraph text={t('legal.privacy.collection.p2')} />
        <View className="mb-2">
          <BulletItem text={t('legal.privacy.collection.p3')} />
          <BulletItem text={t('legal.privacy.collection.p4')} />
          <BulletItem text={t('legal.privacy.collection.p5')} />
        </View>

        <SubSectionHeader text={t('legal.privacy.collection.p6')} />
        <View className="mb-2">
          <BulletItem text={t('legal.privacy.collection.p7')} />
          <BulletItem text={t('legal.privacy.collection.p8')} />
          <BulletItem text={t('legal.privacy.collection.p9')} />
          <BulletItem text={t('legal.privacy.collection.p10')} />
          <BulletItem text={t('legal.privacy.collection.p11')} />
          <BulletItem text={t('legal.privacy.collection.p12')} />
          <BulletItem text={t('legal.privacy.collection.p13')} />
          <BulletItem text={t('legal.privacy.collection.p14')} />
          <BulletItem text={t('legal.privacy.collection.p15')} />
          <BulletItem text={t('legal.privacy.collection.p16')} />
        </View>

        <SubSectionHeader text={t('legal.privacy.collection.p17')} />
        <View className="mb-2 gap-2">
          <Paragraph text={t('legal.privacy.collection.p18')} />
          <Paragraph text={t('legal.privacy.collection.p19')} />
          <Paragraph text={t('legal.privacy.collection.p20')} />
          <Paragraph text={t('legal.privacy.collection.p21')} />
        </View>

        {/* Section 2 */}
        <SectionHeader text={t('legal.privacy.use.title')} />
        <Paragraph text={t('legal.privacy.use.p1')} />
        <View className="mb-4">
          <BulletItem text={t('legal.privacy.use.p2')} />
          <BulletItem text={t('legal.privacy.use.p3')} />
          <BulletItem text={t('legal.privacy.use.p4')} />
          <BulletItem text={t('legal.privacy.use.p5')} />
        </View>
        <Paragraph text={t('legal.privacy.use.p6')} />

        {/* Section 3 */}
        <SectionHeader text={t('legal.privacy.rights.title')} />
        <Paragraph text={t('legal.privacy.rights.p1')} />
        <View className="mb-2">
          <BulletItem text={t('legal.privacy.rights.p2')} />
          <BulletItem text={t('legal.privacy.rights.p3')} />
          <BulletItem text={t('legal.privacy.rights.p4')} />
        </View>

        {/* Section 4 */}
        <SectionHeader text={t('legal.privacy.retention.title')} />
        <Paragraph text={t('legal.privacy.retention.p1')} />

        {/* Section 5 */}
        <SectionHeader text={t('legal.privacy.emails.title')} />
        <Paragraph text={t('legal.privacy.emails.p1')} />

        {/* Section 6 */}
        <SectionHeader text={t('legal.privacy.changes.title')} />
        <Paragraph text={t('legal.privacy.changes.p1')} />

        {/* Section 7 */}
        <SectionHeader text={t('legal.privacy.warning.title')} />
        <Paragraph text={t('legal.privacy.warning.p1')} />

        {/* Section 8 */}
        <SectionHeader text={t('legal.privacy.contact.title')} />
        <Paragraph text={t('legal.privacy.contact.p1')} />
      </ScrollView>
    </SafeAreaView>
  );
}
