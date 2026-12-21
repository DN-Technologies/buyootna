import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import { serviceName } from '@/shared/data/serviceCatalog';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface CompanyLicenseSectionProps {
  specialty: string;
  onOpenActivityModal: () => void;
  // A verified company keeps its «التخصص» (owner)
  locked?: boolean;
}

/**
 * «التخصص» on company edit profile. The licence (number, expiry, image)
 * isn't edited here any more: it's sent with «طلب التوثيق» from المزيد and
 * reviewed before the «موثق» badge.
 */
export default function CompanyLicenseSection({
  specialty,
  onOpenActivityModal,
  locked = false,
}: CompanyLicenseSectionProps) {
  return (
    <View className="mt-5">
      {/* Field: التخصص (it can't change while services from it exist) */}
      <Text
        className="mb-3 font-cairo-medium text-[14px] text-[#111111]"
        style={TEXT_DIR}
      >
        {t('companyApp.specialty')}
      </Text>
      {locked ? (
        <View
          testID="edit-specialty-locked"
          accessibilityState={{ disabled: true }}
          className="h-[46px] flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-[#F5F7F9] px-3"
        >
          <Text
            numberOfLines={1}
            className="flex-1 font-cairo-regular text-[14px] text-[#111111]"
            style={TEXT_DIR}
          >
            {serviceName(specialty)}
          </Text>
          <Feather name="lock" size={16} color="#6B6A6A" />
        </View>
      ) : (
      <TouchableOpacity
        testID="edit-specialty"
        activeOpacity={0.7}
        onPress={onOpenActivityModal}
        className="h-[46px] flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-white px-3"
      >
        <Text
          numberOfLines={1}
          className={`flex-1 font-cairo-regular text-[14px] ${specialty ? 'text-[#111111]' : 'text-[#979797]'}`}
          style={TEXT_DIR}
        >
          {specialty ? serviceName(specialty) : t('companyApp.filter.chooseSpecialty')}
        </Text>
        <Feather name="chevron-down" size={16} color="#111111" />
      </TouchableOpacity>
      )}
    </View>
  );
}
