import { BottomSheetModal } from '@gorhom/bottom-sheet';
import { zodResolver } from '@hookform/resolvers/zod';
import { useFocusEffect } from '@react-navigation/native';
import { useRouter } from 'expo-router';
import { useCallback, useMemo, useRef, useState } from 'react';
import { useForm } from 'react-hook-form';
import { Keyboard, TextInput } from 'react-native';

import { settingsService } from '@/shared/api/settings.service';
import { useOtpResendTimer } from '@/shared/hooks/verification/useOtpResendTimer';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

import {
  ChangePasswordFormValues,
  changePasswordSchema,
} from './changePasswordSchema';

export function useChangePassword() {
  const router = useRouter();
  const { user } = useAuthStore();

  // Bottom Sheet Ref & States
  const bottomSheetRef = useRef<BottomSheetModal>(null);
  const otpInputRef = useRef<TextInput>(null);
  const [otp, setOtp] = useState('');
  const [otpError, setOtpError] = useState('');
  const {
    secondsLeft,
    isReady,
    limitReachedMessage,
    handleResendResult,
    reset,
  } = useOtpResendTimer(45);
  const [isRequestingOtp, setIsRequestingOtp] = useState(false);
  const [isSubmitting, setIsSubmitting] = useState(false);
  // Bumped to remount the inputs, which also resets each field's own
  // show/hide-password toggle
  const [formKey, setFormKey] = useState(0);

  // Form setup
  const { control, handleSubmit, getValues, reset: resetForm } =
    useForm<ChangePasswordFormValues>({
      resolver: zodResolver(changePasswordSchema),
      defaultValues: {
        oldPassword: '',
        newPassword: '',
        confirmPassword: '',
        // Secure by default: revoking other devices on a password change is
        // the expected behavior (QA ticket: old sessions stayed alive). The
        // switch remains functional for explicit opt-out.
        logoutAllDevices: true,
      },
    });

  // Passwords must never linger: this screen lives in the tab navigator, so
  // it stays mounted after "back" and would otherwise show the typed values
  // again on the next visit.
  const clearSensitiveState = useCallback(() => {
    resetForm();
    setOtp('');
    setOtpError('');
    bottomSheetRef.current?.dismiss();
    setFormKey((key) => key + 1);
  }, [resetForm]);

  // Leaving the screen (back, tab switch, another screen on top) wipes it
  useFocusEffect(
    useCallback(() => () => clearSensitiveState(), [clearSensitiveState]),
  );

  // Mask Phone for display in Arabic RTL layout
  const maskedPhone = useMemo(() => {
    if (!user?.phone) return '•••• ••••';
    const phone = user.phone;
    if (phone.length > 4) {
      return phone.slice(0, phone.length - 4) + '••••';
    }
    return '••••';
  }, [user?.phone]);

  // Handle Form Submission - accounts without a phone on file have no way
  // to receive an OTP, so the old password is their sole re-auth factor and
  // we change it directly. Accounts with a phone go through the OTP sheet.
  const onSubmitForm = async () => {
    if (!user?.phone) {
      setIsSubmitting(true);
      const { oldPassword, newPassword, logoutAllDevices } = getValues();
      try {
        await settingsService.changePassword(
          oldPassword,
          newPassword,
          undefined,
          logoutAllDevices,
        );
        clearSensitiveState();
        showAlert(t('common.successTitle'), t('more.password.changed'), [
          { text: t('more.ok'), onPress: () => router.back() },
        ]);
      } catch (e: any) {
        showAlert(
          t('common.error'),
          getApiErrorMessage(e, t('more.password.changeFailed')),
        );
      } finally {
        setIsSubmitting(false);
      }
      return;
    }

    setIsRequestingOtp(true);
    try {
      await settingsService.requestChangePasswordOtp(
        getValues('oldPassword'),
      );
      reset(45);
      setOtp('');
      setOtpError('');
      bottomSheetRef.current?.present();
      // Focus once the sheet's entrance animation has settled: focusing at
      // mount (autoFocus) raced the presentation and left the keyboard
      // fighting the sheet's position, hiding the OTP boxes behind it.
      setTimeout(() => otpInputRef.current?.focus(), 600);
    } catch (e: any) {
      showAlert(
        t('common.error'),
        getApiErrorMessage(e, t('more.password.sendCodeFailed')),
      );
    } finally {
      setIsRequestingOtp(false);
    }
  };

  // Resend OTP Action
  const handleResendOtp = async () => {
    // The success alert is a native Modal, which iOS can visibly delay
    // presenting while a keyboard is still open/animating -- dismiss it
    // up front so the alert isn't competing with that by the time the
    // request resolves (the countdown timer, a plain text re-render, has
    // no such delay, which is what made the two look out of sync).
    Keyboard.dismiss();
    try {
      await settingsService.requestChangePasswordOtp(
        getValues('oldPassword'),
      );
      setOtp('');
      setOtpError('');
      handleResendResult({ success: true });
      showAlert(t('common.successTitle'), t('more.password.codeResent'));
    } catch (e: any) {
      const code = e?.response?.data?.code;
      const retryAfter = e?.response?.data?.retryAfter;
      const message = getApiErrorMessage(e, t('more.password.resendFailed'));
      handleResendResult({ success: false, code, retryAfter, message });
      // Cooldown/daily-limit state is rendered inline below — an alert on
      // top of that would just be redundant.
      if (code !== 'OTP_COOLDOWN' && code !== 'OTP_DAILY_LIMIT') {
        showAlert(t('common.error'), message);
      }
    }
  };

  // Final Code Verification & Password Change
  const handleVerifyOtp = async () => {
    if (otp.length < 6) {
      setOtpError(t('more.password.enterFullCode'));
      return;
    }
    setOtpError('');
    setIsSubmitting(true);
    const { oldPassword, newPassword, logoutAllDevices } = getValues();
    try {
      await settingsService.changePassword(
        oldPassword,
        newPassword,
        otp,
        logoutAllDevices,
      );
      // Also dismisses the OTP sheet
      clearSensitiveState();
      showAlert(t('common.successTitle'), t('more.password.changed'), [
        {
          text: t('more.ok'),
          onPress: () => router.back(),
        },
      ]);
    } catch (e: any) {
      setOtpError(
        getApiErrorMessage(e, t('more.password.codeInvalid')),
      );
      // Let the user retype immediately instead of having to clear the
      // stale wrong/expired code themselves first.
      setOtp('');
      otpInputRef.current?.focus();
    } finally {
      setIsSubmitting(false);
    }
  };

  const handleBack = () => {
    router.back();
  };

  return {
    control,
    handleSubmit,
    onSubmitForm,
    isRequestingOtp,
    isSubmitting,
    bottomSheetRef,
    otpInputRef,
    otp,
    setOtp,
    otpError,
    secondsLeft,
    isReady,
    limitReachedMessage,
    maskedPhone,
    handleResendOtp,
    handleVerifyOtp,
    handleBack,
    formKey,
  };
}

export default useChangePassword;
