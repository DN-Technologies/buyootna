import { useRouter } from 'expo-router';
import { useEffect, useMemo, useState } from 'react';
import { KeyboardAvoidingView, Platform, ScrollView } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import {
  CompanyEditProfileHeader as OfficeEditProfileHeader,
  CompanyLogoUpload as OfficeLogoUpload,
  CompanySaveButton as OfficeSaveButton,
} from '@/features/company/components/edit-profile';
import apiClient from '@/shared/api/api';
import { settingsService } from '@/shared/api/settings.service';
import CoverPicker, { useCoverEdit } from '@/shared/components/profile/CoverPicker';
import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { readableLocation } from '@/shared/utils/location';
import { type PickedImage, pickSquareImage } from '@/shared/utils/pickImage';

import OfficeGeneralInfoSection from './OfficeGeneralInfoSection';

export default function OfficeEditProfile() {
  const router = useRouter();
  const { user, refreshProfile } = useAuthStore();
  const { activeIdentity, displayName, avatarUrl } = useIdentity();

  const officeData = activeIdentity?.officeData;

  // Helper to strip Kuwait prefix for display next to +965 pill
  const stripKuwaitPrefix = (val?: string | null) => {
    if (!val) return '';
    return val.replace(/^(?:\+?965)/, '');
  };

  // Initial values
  const initialValues = useMemo(
    () => ({
      name: officeData?.name || displayName || '',
      email: user?.email || '',
      // Never a made-up number: empty when the account has none
      phone: stripKuwaitPrefix(user?.phone) || '',
      // Never a made-up place; a raw map pin opens empty
      hqLocation: readableLocation(officeData?.hqLocation),
      // Never made-up text: it was saved as the office's bio (owner)
      about: officeData?.about || '',
      // مواعيد العمل as JSON text (WorkingDay[]); '' when not set. It used
      // to be typed into `services`, overwriting the office's services text
      workingHours: officeData?.workingHours
        ? JSON.stringify(officeData.workingHours)
        : '',
    }),
    [officeData, displayName, user]
  );

  // Form states
  const [name, setName] = useState(initialValues.name);
  const [email, setEmail] = useState(initialValues.email);
  const [phone, setPhone] = useState(initialValues.phone);
  // The phone is required only when it signs the account in: an office that
  // signs in by email may have none (the API accepts that). Unknown: not
  // required, as on the individual's edit profile
  const [phoneRequired, setPhoneRequired] = useState(false);
  useEffect(() => {
    settingsService
      .getLoginMethod()
      .then((m) => setPhoneRequired((m.loginMethod ?? 'BOTH') !== 'EMAIL'))
      .catch(() => setPhoneRequired(false));
  }, []);
  const [hqLocation, setHqLocation] = useState(initialValues.hqLocation);
  // The map pin picked with the address (QA: only the text was kept, so the
  // profile's address could open the map in the wrong spot)
  const initialPin =
    typeof officeData?.latitude === 'number' &&
    typeof officeData?.longitude === 'number'
      ? { latitude: officeData.latitude, longitude: officeData.longitude }
      : null;
  const [hqPin, setHqPin] = useState(initialPin);
  const [about, setAbout] = useState(initialValues.about);
  const [workingHours, setWorkingHours] = useState(initialValues.workingHours);

  // File states
  const [logoFile, setLogoFile] = useState<PickedImage | null>(null);
  // «صورة الغلاف» (owner: a photo instead of the navy band)
  const cover = useCoverEdit(officeData?.coverUrl);

  // Modals & submission state
  const [isSubmitting, setIsSubmitting] = useState(false);

  // Determine dirty state (modified)
  const isDirty = useMemo(() => {
    return (
      name !== initialValues.name ||
      email !== initialValues.email ||
      phone !== initialValues.phone ||
      hqLocation !== initialValues.hqLocation ||
      hqPin?.latitude !== initialPin?.latitude ||
      hqPin?.longitude !== initialPin?.longitude ||
      about !== initialValues.about ||
      workingHours !== initialValues.workingHours ||
      logoFile !== null ||
      cover.dirty
    );
  }, [
    name,
    email,
    phone,
    hqLocation,
    hqPin,
    initialPin?.latitude,
    initialPin?.longitude,
    about,
    workingHours,
    logoFile,
    cover.dirty,
    initialValues,
  ]);

  // Document Pickers
  // The camera or the photo library, square-cropped: it opened the Files
  // app, where people don't keep their photos (QA)
  const pickLogo = async () => {
    const picked = await pickSquareImage();
    if (picked) setLogoFile(picked);
  };

  // Submit
  const handleSubmit = async () => {
    if (!isDirty || isSubmitting) return;

    if (!name.trim()) {
      showAlert('تنبيه', 'يرجى إدخال اسم المكتب');
      return;
    }
    // Required when it signs the account in; a number typed in must be whole
    const phoneDigits = phone.replace(/\D/g, '').slice(-8);
    if (phoneDigits === '' && phoneRequired) {
      showAlert('تنبيه', 'رقم الهاتف مطلوب للتواصل معك.');
      return;
    }
    if (phoneDigits !== '' && phoneDigits.length !== 8) {
      showAlert('تنبيه', 'يرجى إدخال رقم هاتف صحيح من 8 أرقام.');
      return;
    }

    setIsSubmitting(true);
    try {
      const formatKuwaitPhone = (val?: string | null) => {
        if (!val) return '';
        const cleaned = val.trim();
        if (!cleaned) return '';
        if (cleaned.startsWith('+')) return cleaned;
        if (cleaned.startsWith('965')) return `+${cleaned}`;
        return `+965${cleaned}`;
      };

      // 1. The account's fields. Office fields go to the identity below:
      //    /users/profile rejects the licence ones (unknown properties)
      await apiClient.patch('/users/profile', {
        name,
        email,
        phone: formatKuwaitPhone(phone),
        // No WhatsApp: offices are reached by phone or in-app chat
      });

      // 2. The office's own fields, with any picked files
      const formData = new FormData();
      formData.append('name', name);
      formData.append('hqLocation', hqLocation);
      if (hqPin) {
        formData.append('latitude', String(hqPin.latitude));
        formData.append('longitude', String(hqPin.longitude));
      }
      formData.append('about', about);
      if (workingHours) formData.append('workingHours', workingHours);

      if (logoFile) {
        formData.append('logo', {
          uri: logoFile.uri,
          name: logoFile.name || 'logo.jpg',
          type: logoFile.mimeType || 'image/jpeg',
        } as any);
      }
      cover.appendTo(formData);

      await apiClient.patch(
        `/identities/${activeIdentity?.id || ''}`,
        formData,
        {
          headers: { 'Content-Type': 'multipart/form-data' },
        }
      );

      await refreshProfile();
      showAlert('نجاح', 'تم تحديث الملف الشخصي بنجاح', [
        { text: 'موافق', onPress: () => router.back() },
      ]);
    } catch (error: any) {
      console.error('Update office profile error:', error);
      const msg =
        error.response?.data?.message || 'حدث خطأ أثناء تحديث البيانات';
      showAlert('خطأ', Array.isArray(msg) ? msg.join('\n') : msg);
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white">
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        className="flex-1"
      >
        {/* 1. Header */}
        <OfficeEditProfileHeader onBack={() => router.back()} />

        <ScrollView
          showsVerticalScrollIndicator={false}
          contentContainerStyle={{ paddingHorizontal: 16, paddingBottom: 120 }}
        >
          {/* 2. Cover, then the logo */}
          <CoverPicker type="OFFICE" uri={cover.shownUri} onPress={cover.open} />
          <OfficeLogoUpload
            type="OFFICE"
            avatarUri={logoFile?.uri || avatarUrl}
            onPickLogo={pickLogo}
          />

          {/* 3. Section 1: عن المكتب */}
          <OfficeGeneralInfoSection
            name={name}
            setName={setName}
            email={email}
            setEmail={setEmail}
            phone={phone}
            setPhone={setPhone}
            hqLocation={hqLocation}
            setHqLocation={setHqLocation}
            hqPin={hqPin}
            setHqPin={setHqPin}
            about={about}
            setAbout={setAbout}
            workingHours={workingHours}
            setWorkingHours={setWorkingHours}
          />

          {/* 4. Section 2: رخصة المكتب */}
        </ScrollView>

        {/* 5. Bottom Action Button */}
        <OfficeSaveButton
          isDirty={isDirty}
          isSubmitting={isSubmitting}
          onPress={handleSubmit}
        />

      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}
