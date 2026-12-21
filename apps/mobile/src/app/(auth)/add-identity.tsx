import { Feather } from '@expo/vector-icons';
import { router } from 'expo-router';
import {
  Platform,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompanyIcon, IndividualIcon, OwnerIcon } from '@/assets/icons/account';
import { ArrowBackIcon } from '@/assets/icons/home/property';
import { PROVIDERS_FLAG } from '@/features/providers/api';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { IdentityType } from '@/shared/store/useAuthStore';
import { FORWARD_CHEVRON, MIRROR_IN_LTR, TEXT_DIR } from '@/shared/utils/rtlText';

interface IdentityOption {
  type: IdentityType;
  title: string;
  description: string;
  icon?: any;
  route: string;
}

const identityOptions: IdentityOption[] = [
  {
    type: 'INDIVIDUAL',
    title: t('auth.addIdentity.individualAccount'),
    description: t('auth.addIdentity.individualAccountHint'),
    icon: require('@/assets/icons/individual-icon.svg'),
    route: '/(auth)/add-identity-individual',
  },
  {
    type: 'COMPANY',
    title: t('auth.addIdentity.companyAccount'),
    description: t('auth.addIdentity.companyAccountHint'),
    route: '/(auth)/add-identity-company',
  },
  {
    type: 'OFFICE',
    title: t('auth.addIdentity.officeAccount'),
    description: t('auth.addIdentity.officeAccountHint'),
    route: '/(auth)/add-identity-office',
  },
];

// «مقدم خدمة فردي»: only while the individual-providers flag is on
const providerOption: IdentityOption = {
  type: 'PROVIDER',
  title: t('auth.accountType.provider'),
  description: t('auth.accountType.providerHint'),
  route: '/(provider)/provider-signup',
};

export default function AddIdentityScreen() {
  const { canCreateIdentity } = useIdentity();
  const providersOn = useFeatureFlag(PROVIDERS_FLAG);
  const options = providersOn ? [...identityOptions, providerOption] : identityOptions;

  const handleSelect = (option: IdentityOption) => {
    if (option.type !== 'PROVIDER' && !canCreateIdentity(option.type)) {
      // TODO: Show toast that this identity type is already created
      return;
    }
    router.push(option.route as any);
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      {/* Header */}
      <View className="flex-row items-center justify-between px-6 pb-4 pt-2">
        <TouchableOpacity
          onPress={() => router.back()}
          className="h-10 w-10 items-center justify-center rounded-full"
        >
          <View style={MIRROR_IN_LTR}>
            <ArrowBackIcon size={15} color="#111111" />
          </View>
        </TouchableOpacity>
        <Text className="font-cairo-semibold leading-[22px] text-lg text-charcoal">
          {t('auth.addIdentity.title')}
        </Text>
        <View className="w-10" />
      </View>

      {/* Content */}
      <View className="flex-1 px-6 pt-4">
        <Text
          className="mb-2 font-cairo-semibold text-xl text-charcoal"
          style={TEXT_DIR}
        >
          {t('auth.addIdentity.chooseType')}
        </Text>
        <Text
          className="mb-8 font-cairo-medium text-sm text-gray-medium"
          style={TEXT_DIR}
        >
          {t('auth.addIdentity.hint')}
        </Text>

        {/* Identity Options */}
        {options.map((option) => {
          // An existing provider profile opens too: the form carries on, or
          // its home shows where the application stands
          const isDisabled =
            option.type !== 'PROVIDER' && !canCreateIdentity(option.type);

          return (
            <TouchableOpacity
              key={option.type}
              activeOpacity={0.8}
              disabled={isDisabled}
              onPress={() => handleSelect(option)}
              className={`mb-4 flex-row items-center rounded-2xl border p-4 ${
                isDisabled
                  ? 'border-gray-200 bg-gray-50 opacity-60'
                  : 'border-gray-200 bg-white'
              }`}
            >
              {/* Icon */}
              <View className="h-14 w-14 items-center justify-center rounded-full bg-accent">
                {option.type === 'INDIVIDUAL' && <IndividualIcon size={28} />}
                {option.type === 'COMPANY' && <CompanyIcon size={28} />}
                {option.type === 'OFFICE' && <OwnerIcon size={28} />}
                {option.type === 'PROVIDER' && (
                  <Feather name="tool" size={24} color="#C5A36D" />
                )}
              </View>

              {/* Info */}
              <View className="ml-4 flex-1">
                <View className="flex-row items-center">
                  <Text
                    className="font-cairo-bold text-base text-charcoal"
                    style={TEXT_DIR}
                  >
                    {option.title}
                  </Text>
                  {isDisabled && (
                    <View className="ml-2 rounded-full bg-gray-200 px-2 py-0.5">
                      <Text
                        className="font-cairo-medium text-xs text-gray-500"
                        style={{ paddingTop: Platform.OS === 'ios' ? 2 : 0 }}
                      >
                        {t('auth.addIdentity.exists')}
                      </Text>
                    </View>
                  )}
                </View>
                <Text
                  className="font-cairo-medium text-sm text-gray-medium"
                  style={TEXT_DIR}
                  numberOfLines={2}
                >
                  {option.description}
                </Text>
              </View>

              {/* Arrow */}
              {!isDisabled && (
                <Feather name={FORWARD_CHEVRON} size={20} color="#9CA3AF" />
              )}
            </TouchableOpacity>
          );
        })}
      </View>
    </SafeAreaView>
  );
}
