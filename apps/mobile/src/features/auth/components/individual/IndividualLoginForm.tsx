import { zodResolver } from '@hookform/resolvers/zod';
import { useRouter } from 'expo-router';
import { useForm } from 'react-hook-form';
import { ActivityIndicator, Text, TouchableOpacity, View } from 'react-native';

import { LoginFormValues, loginSchema } from '@/features/auth/authSchemas';
import { SocialAuthButtons } from '@/features/auth/components/SocialAuthButtons';
import FormInput from '@/shared/components/ui/FormInput';
import { t } from '@/shared/i18n';

interface IndividualLoginFormProps {
  onSubmit: (data: LoginFormValues) => void;
  onOpenProfiles: () => void;
  onGooglePress: () => void;
  onApplePress: () => void;
  // The regular login submit is in flight.
  isLoading?: boolean;
  // Independent per-provider loading, so tapping one doesn't spin the other.
  isGoogleLoading?: boolean;
  isAppleLoading?: boolean;
}

export const IndividualLoginForm: React.FC<IndividualLoginFormProps> = ({
  onSubmit,
  onOpenProfiles,
  onGooglePress,
  onApplePress,
  isLoading = false,
  isGoogleLoading = false,
  isAppleLoading = false,
}) => {
  const router = useRouter();

  const { control, handleSubmit } = useForm<LoginFormValues>({
    resolver: zodResolver(loginSchema),
    mode: 'onTouched',
  });

  const handleLogin = (data: LoginFormValues) => {
    onSubmit(data);
  };

  return (
    <View className="flex-1">
      <FormInput
        control={control}
        name="identifier"
        label={t('auth.field.emailOrPhone')}
        placeholder="alisalem@gmail.com"
        autoCapitalize="none"
        testID="individual-login-identifier-input"
      />

      <FormInput
        control={control}
        name="password"
        label={t('auth.field.password')}
        placeholder="**************"
        isPassword={true}
        testID="individual-login-password-input"
      />

      {/* هل نسيت كلمة المرور؟ on the right (start, in RTL) */}
      <View className="mb-8 w-full flex-row items-center justify-start">
        <TouchableOpacity
          activeOpacity={0.7}
          onPress={() => router.push('/(auth)/forgot-password')}
        >
          <Text className="font-cairo-medium text-sm text-primary">
            {t('auth.login.forgotPassword')}
          </Text>
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        activeOpacity={0.8}
        onPress={handleSubmit(handleLogin)}
        disabled={isLoading}
        className={`mb-4 h-[48px] w-full items-center justify-center rounded-3xl bg-primary ${isLoading ? 'bg-primary/70' : 'bg-primary'}`}
      >
        {isLoading ? (
          <ActivityIndicator color="white" size="small" />
        ) : (
          <Text className="font-cairo-semibold text-[14px] leading-[24px] text-white">
            {t('auth.logInAction')}
          </Text>
        )}
      </TouchableOpacity>

      <SocialAuthButtons
        onGooglePress={onGooglePress}
        onApplePress={onApplePress}
        isGoogleLoading={isGoogleLoading}
        isAppleLoading={isAppleLoading}
        disabled={isLoading}
      />

      <TouchableOpacity
        activeOpacity={0.7}
        onPress={onOpenProfiles}
        className="mt-1 items-center pb-4"
      >
        <Text className="font-cairo-semibold text-base text-charcoal">
          {t('auth.login.continueSaved')}
        </Text>
      </TouchableOpacity>
    </View>
  );
};
