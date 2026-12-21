import { Feather } from '@expo/vector-icons';
import { zodResolver } from '@hookform/resolvers/zod';
import { router } from 'expo-router';
import { useState } from 'react';
import { useForm } from 'react-hook-form';
import {
  ActivityIndicator,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { z } from 'zod';

import apiClient from '@/shared/api/api';
import FormInput from '@/shared/components/ui/FormInput';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { BACK_ARROW } from '@/shared/utils/rtlText';

const individualIdentitySchema = z.object({
  name: z.string().min(2, t('auth.validation.nameMoreThan2')),
  whatsapp: z.string().min(8, t('auth.validation.whatsappInvalid')).optional().or(z.literal('')),
});

type IndividualIdentityValues = z.infer<typeof individualIdentitySchema>;

export default function AddIdentityIndividualScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);
  const switchIdentity = useAuthStore((state) => state.switchIdentity);

  const openIndividualHome = async (identityId?: string) => {
    try {
      if (identityId) await switchIdentity(identityId);
      resetToIdentityHome('INDIVIDUAL');
    } catch (error) {
      showAlert(
        t('common.error'),
        getApiErrorMessage(error, t('auth.addIdentity.openIndividualFailed')),
      );
      resetToIdentityHome(useAuthStore.getState().activeIdentity?.type);
    }
  };

  const { control, handleSubmit } = useForm<IndividualIdentityValues>({
    resolver: zodResolver(individualIdentitySchema),
    defaultValues: {
      name: '',
      whatsapp: '',
    },
    mode: 'onTouched',
  });

  const onSubmit = async (data: IndividualIdentityValues) => {
    setIsLoading(true);
    try {
      const response = await apiClient.post('/identities/individual', {
        name: data.name,
        whatsapp: data.whatsapp || undefined,
      });
      const identityId: string | undefined = response.data?.id;

      // Refresh store to include the new identity
      await refreshProfile();

      // Switch to it and open its home: it went to the individual «المزيد»
      // still as the company, under the company's tabs (QA)
      showAlert(t('common.success'), t('auth.addIdentity.individualAdded'), [
        {
          text: t('common.ok'),
          onPress: () => void openIndividualHome(identityId),
        },
      ]);
    } catch (error: any) {
      let errorMsg = t('auth.addIdentity.failed');
      if (error.response?.data?.message) {
        const message = error.response.data.message;
        errorMsg = Array.isArray(message) ? message.join('\n') : message;
      }
      showAlert(t('common.error'), errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* Header */}
        <View className="flex-row items-center justify-between px-6 pb-4 pt-2">
          <TouchableOpacity
            onPress={() => router.back()}
            className="h-10 w-10 items-center justify-center rounded-full bg-gray-100"
          >
            <Feather name={BACK_ARROW} size={20} color="#111111" />
          </TouchableOpacity>
          <Text className="font-cairo-bold text-lg text-charcoal">
            {t('auth.addIdentity.individualTitle')}
          </Text>
          <View className="w-10" />
        </View>

        <ScrollView
          contentContainerStyle={{
            flexGrow: 1,
            paddingHorizontal: 24,
            paddingVertical: 20,
          }}
          showsVerticalScrollIndicator={false}
        >
          <Text className="mb-6 text-left font-cairo-medium text-sm text-gray-medium">
            {t('auth.addIdentity.individualHint')}
          </Text>

          <FormInput
            control={control}
            name="name"
            label={t('auth.field.fullName')}
            placeholder={t('auth.field.fullNamePlaceholder')}
          />

          <FormInput
            control={control}
            name="whatsapp"
            label={t('auth.field.whatsappOptional')}
            placeholder="96512345678"
            keyboardType="phone-pad"
            isRequired={false}
          />

          <TouchableOpacity
            activeOpacity={0.8}
            onPress={handleSubmit(onSubmit)}
            disabled={isLoading}
            className={`mt-8 h-[48px] w-full items-center justify-center rounded-3xl bg-primary ${
              isLoading ? 'bg-primary/70' : 'bg-primary'
            }`}
          >
            {isLoading ? (
              <ActivityIndicator color="white" size="small" />
            ) : (
              <Text className="font-cairo-semibold text-[14px] leading-[24px] text-white">
                {t('auth.addIdentity.confirmAdd')}
              </Text>
            )}
          </TouchableOpacity>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
