import { Feather } from '@expo/vector-icons';
import * as DocumentPicker from 'expo-document-picker';
import { router } from 'expo-router';
import { useState } from 'react';
import {
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { CompanySignupFormValues } from '@/features/auth/companyAuthSchemas';
import { CompanySignupForm } from '@/features/auth/components/company/CompanySignupForm';
import apiClient from '@/shared/api/api';
import { t } from '@/shared/i18n';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { type PickedImage, pickSquareImage } from '@/shared/utils/pickImage';
import { BACK_ARROW } from '@/shared/utils/rtlText';

export default function AddIdentityOfficeScreen() {
  const [isLoading, setIsLoading] = useState(false);
  const refreshProfile = useAuthStore((state) => state.refreshProfile);

  const [logoFile, setLogoFile] = useState<PickedImage | null>(null);
  const [licenseFile, setLicenseFile] =
    useState<DocumentPicker.DocumentPickerAsset | null>(null);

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

  const onSubmit = async (data: CompanySignupFormValues): Promise<boolean> => {
    setIsLoading(true);
    try {
      const formData = new FormData();
      // The form only submits once ticked; the API requires and records it
      formData.append('acceptTerms', 'true');
      formData.append('name', data.name);
      formData.append('licenseNumber', data.licenseNumber || '');
      formData.append('services', data.services || '');
      formData.append('hqLocation', data.hqLocation || '');
      formData.append('about', data.about || '');
      formData.append('licenseActivity', data.licenseActivity || '');
      formData.append('licenseExpiry', data.licenseExpiry || '');

      if (logoFile) {
        formData.append('logo', {
          uri: logoFile.uri,
          name: logoFile.name || 'logo.jpg',
          type: logoFile.mimeType || 'image/jpeg',
        } as any);
      }

      if (licenseFile) {
        formData.append('license', {
          uri: licenseFile.uri,
          name: licenseFile.name || 'license.jpg',
          type: licenseFile.mimeType || 'image/jpeg',
        } as any);
      }

      await apiClient.post('/identities/office', formData, {
        headers: {
          'Content-Type': 'multipart/form-data',
        },
      });

      await refreshProfile();
      return true;
    } catch (error: any) {
      let errorMsg = t('auth.addIdentity.failed');
      if (error.response?.data?.message) {
        const message = error.response.data.message;
        errorMsg = Array.isArray(message) ? message.join('\n') : message;
      }
      showAlert(t('common.error'), errorMsg);
      return false;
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
            {t('auth.addIdentity.officeTitle')}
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
          <CompanySignupForm
            type="office"
            onSubmit={onSubmit}
            logoFile={logoFile}
            pickLogo={pickLogo}
            licenseFile={licenseFile}
            pickLicense={pickLicense}
            isLoading={isLoading}
            includeAccountFields={false}
          />
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
