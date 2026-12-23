import { BottomSheetModal } from '@gorhom/bottom-sheet';
import * as DocumentPicker from 'expo-document-picker';
import { router, useLocalSearchParams } from 'expo-router';
import { useRef, useState } from 'react';

import {
  CompanyLoginFormValues,
  CompanySignupFormValues,
} from '@/features/auth/companyAuthSchemas';
import { track } from '@/shared/analytics/analytics';
import apiClient from '@/shared/api/api';
import { type ResendOtpResult } from '@/shared/hooks/verification/useOtpResendTimer';
import { t } from '@/shared/i18n';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { type IdentityType, useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { type PickedImage, pickSquareImage } from '@/shared/utils/pickImage';
import { AccountType } from '@/types';

import { isPhoneIdentifier } from '../authSchemas';
import { requireTermsAccepted } from '../terms';
import { loginAs, signInAfterSignup } from '../utils/loginAs';

export type BusinessAuthMode = 'login' | 'signup';
export type AuthMode = BusinessAuthMode;

export function useBusinessAuth() {
  const params = useLocalSearchParams<{
    type?: 'company' | 'office';
    mode?: string;
  }>();
  const type = params.type || 'company';

  // «إنشاء حساب» › شركة opens the sign-up; it opened on تسجيل الدخول (QA)
  const [mode, setMode] = useState<AuthMode>(
    params.mode === 'signup' ? 'signup' : 'login',
  );
  const [isLoading, setIsLoading] = useState(false);
  const setAuth = useAuthStore((state) => state.setAuth);

  const [logoFile, setLogoFile] = useState<PickedImage | null>(null);
  const [licenseFile, setLicenseFile] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

  // Refs for the Bottom Sheets
  const accountTypeSheetRef = useRef<BottomSheetModal>(null);
  const profileSheetRef = useRef<BottomSheetModal>(null);

  // The camera or the photo library, square-cropped: it opened the Files
  // app, where people don't keep their photos (QA)
  const pickLogo = async () => {
    const picked = await pickSquareImage();
    if (picked) setLogoFile(picked);
  };

  const pickLicense = async () => {
    const result = await DocumentPicker.getDocumentAsync({
      type: ['image/jpeg', 'image/png', 'application/pdf'],
      copyToCacheDirectory: true,
    });
    if (!result.canceled && result.assets.length > 0) {
      setLicenseFile(result.assets[0]);
    }
  };

  // Signs in to the company or office persona picked above, straight to its
  // dashboard (never the individual one first)
  const onLogin = async (
    data: CompanyLoginFormValues,
  ) => {
    setIsLoading(true);
    try {
      await loginAs(
        { identifier: data.identifier, password: data.password },
        type === 'office' ? 'OFFICE' : 'COMPANY',
        setAuth,
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleAccountTypeChange = (newType: AccountType) => {
    if (newType === 'individual') {
      router.replace('/(auth)/individual-auth');
    } else if (newType === 'office') {
      router.setParams({ type: 'office' });
    } else if (newType === 'company') {
      router.setParams({ type: 'company' });
    }
  };

  const endpoint =
    type === 'office' ? '/users/register/office' : '/users/register/company';

  // The sign-up form as sent: the first time and on «إعادة الإرسال»
  const buildSignupForm = (data: CompanySignupFormValues) => {
    // 1. Create a new FormData object
    const formData = new FormData();

    // 2. Append all text fields from React Hook Form
    formData.append('name', data.name);
    // «البريد الإلكتروني أو رقم الهاتف»: whichever was typed
    const contact = signupContactOf(data);
    formData.append(contact.channel, contact.value);
    formData.append('password', data.password || '');
    formData.append('services', data.services || '');
    formData.append('hqLocation', data.hqLocation || '');
    if (type === 'company' && data.serviceAreas) {
      formData.append('serviceAreas', data.serviceAreas);
    }
    formData.append('about', data.about || '');
    if (type === 'company') {
      // «التخصص»; the licence comes later with «طلب التوثيق»
      formData.append('specialty', data.specialty || '');
    } else {
      formData.append('licenseActivity', data.licenseActivity || '');
      formData.append('licenseNumber', data.licenseNumber || '');
      formData.append('licenseExpiry', data.licenseExpiry || '');
    }

    // 3. Append files
    if (logoFile) {
      formData.append('logo', {
        uri: logoFile.uri,
        name: logoFile.name || 'logo.jpg',
        type: logoFile.mimeType || 'image/jpeg',
      } as any);
    }

    if (type === 'office' && licenseFile) {
      formData.append('license', {
        uri: licenseFile.uri,
        name: licenseFile.name || 'license.jpg',
        type: licenseFile.mimeType || 'image/jpeg',
      } as any);
    }

    // The account is made only once the code is entered (QA): by email, or
    // by SMS for a phone
    formData.append('verification', contact.channel);
    return formData;
  };

  // The form waiting for its code, and the email or phone it went to
  const pendingSignupRef = useRef<CompanySignupFormValues | null>(null);
  const [signupContact, setSignupContact] = useState<SignupContact | null>(
    null,
  );

  // «إنشاء حساب»: sends the form; the server emails a code and creates
  // nothing yet. 'otp' moves the form on to «تحقق من الرمز», its last step
  const onSignupFinal = async (
    data: CompanySignupFormValues,
  ): Promise<boolean | 'otp'> => {
    if (!requireTermsAccepted()) return false;
    track('signup_started', { method: signupContactOf(data).channel });
    setIsLoading(true);
    try {
      await apiClient.post(endpoint, buildSignupForm(data), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      pendingSignupRef.current = data;
      setSignupContact(signupContactOf(data));
      return 'otp';
    } catch (error: any) {
      showAlert(
        t('auth.signup.failed'),
        getApiErrorMessage(error, t('auth.signup.error')),
      );
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // The profile signed in to once the account exists (null: not signed in)
  const signedInRef = useRef<IdentityType | null>(null);

  // The emailed code: only now is the company/office created. It is then
  // signed in to with the email and password just entered: the verify call
  // makes no session, and «العودة الى الرئيسية» opened the guest home (QA)
  const onVerifySignupOtp = async (otp: string): Promise<boolean> => {
    setIsLoading(true);
    try {
      if (!signupContact) throw new Error('no signup waiting');
      await apiClient.post(`${endpoint}/verify`, {
        [signupContact.channel]: signupContact.value,
        otp,
      });
      const data = pendingSignupRef.current;
      signedInRef.current = data?.password
        ? await signInAfterSignup(
            { identifier: signupContact.value, password: data.password },
            type === 'office' ? 'OFFICE' : 'COMPANY',
            setAuth,
          )
        : null;
      return true;
    } catch (error: any) {
      showAlert(t('common.error'), getApiErrorMessage(error, t('auth.otp.wrongCode')));
      return false;
    } finally {
      setIsLoading(false);
    }
  };

  // «إعادة الإرسال»: the same form again (no account exists to send "for")
  const onResendSignupOtp = async (): Promise<ResendOtpResult> => {
    const data = pendingSignupRef.current;
    if (!data) return { success: false, message: t('auth.signup.sessionExpired') };
    try {
      await apiClient.post(endpoint, buildSignupForm(data), {
        headers: { 'Content-Type': 'multipart/form-data' },
      });
      showAlert(t('common.success'), t('auth.otp.resent'));
      return { success: true };
    } catch (error: any) {
      const code = error?.response?.data?.code;
      const retryAfter = error?.response?.data?.retryAfter;
      const message = getApiErrorMessage(error, t('auth.otp.resendFailed'));
      if (code !== 'OTP_COOLDOWN' && code !== 'OTP_DAILY_LIMIT') {
        showAlert(t('common.error'), message);
      }
      return { success: false, code, retryAfter, message };
    }
  };

  // «العودة الى الرئيسية» on the success sheet: the new profile's home,
  // signed in. If signing in failed, the guest home and a way to log in
  const onSignupDone = () => {
    const signedIn = signedInRef.current;
    resetToIdentityHome(signedIn);
    if (!signedIn) {
      showAlert(
        t('auth.signup.accountCreated'),
        t('auth.signup.logInWithEmail'),
      );
    }
  };

  const handleBack = () => {
    router.back();
  };

  return {
    type,
    mode,
    setMode,
    isLoading,
    logoFile,
    licenseFile,
    pickLogo,
    pickLicense,
    accountTypeSheetRef,
    profileSheetRef,
    onLogin,
    onSignupFinal,
    // Where the code went, shown on «تحقق من الرمز»
    signupIdentifier: signupContact?.value ?? '',
    onVerifySignupOtp,
    onSignupDone,
    onResendSignupOtp,
    handleAccountTypeChange,
    handleBack,
  };
}

export default useBusinessAuth;

export interface SignupContact {
  channel: 'email' | 'phone';
  value: string;
}

/** The sign-up's email or phone, and so where its code goes. */
export function signupContactOf(data: CompanySignupFormValues): SignupContact {
  const value = (data.identifier ?? '').trim();
  return {
    channel: isPhoneIdentifier(value) ? 'phone' : 'email',
    value,
  };
}
