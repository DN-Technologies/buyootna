import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { useQueryClient } from '@tanstack/react-query';
import { useLocalSearchParams, useRouter } from 'expo-router';
import { useRef, useState } from 'react';
import {
  ActivityIndicator,
  ScrollView,
  Text,
  TouchableOpacity,
  View,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import CompanyFormHeader from '@/features/company/components/CompanyFormHeader';
import CompanySuccessSheet from '@/features/company/components/CompanySuccessSheet';
import { officeService } from '@/shared/api/office.service';
import { resetToIdentityHome } from '@/shared/navigation/getIdentityHomeRoute';
import { useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';
import { presentSheet } from '@/shared/utils/presentSheet';

const RTL = { writingDirection: 'rtl' as const };

function Detail({ label, value, testID }: { label: string; value: string; testID: string }) {
  return (
    <View className="gap-1.5 py-2">
      <Text className="font-cairo-medium text-[13px] text-[#A0A0A0]" style={{ lineHeight: 20, ...RTL }}>
        {label}
      </Text>
      <Text
        testID={testID}
        className="font-cairo-bold text-[14px] text-[#15304D]"
        style={{ lineHeight: 22, ...RTL }}
      >
        {value}
      </Text>
    </View>
  );
}

/**
 * «معاينة الخدمة» (Figma 4494:142791): how the service will show to users;
 * «إضافة الخدمة» adds it and shows «تمت إضافة الخدمة بنجاح!» (4494:142925).
 */
export default function OfficeServicePreviewScreen() {
  const router = useRouter();
  const queryClient = useQueryClient();
  const officeId = useAuthStore((s) => s.activeIdentity?.id);
  const params = useLocalSearchParams<{ type: string; title: string; description: string }>();
  const draft = {
    type: String(params.type ?? ''),
    title: String(params.title ?? ''),
    description: String(params.description ?? ''),
  };
  const successRef = useRef<BottomSheetModal>(null);
  const [saving, setSaving] = useState(false);
  const [added, setAdded] = useState(false);

  const add = async () => {
    if (saving || added) return;
    setSaving(true);
    try {
      await officeService.createService(draft);
      setAdded(true);
      // The home's «خدمات نشطة» and the profile's «الخدمات» show it
      void queryClient.invalidateQueries({ queryKey: ['officeHome'] });
      if (officeId) void queryClient.invalidateQueries({ queryKey: ['office', officeId] });
      presentSheet(successRef);
    } catch (error) {
      showAlert('خطأ', getApiErrorMessage(error, 'تعذر إضافة الخدمة'));
    } finally {
      setSaving(false);
    }
  };

  return (
    <SafeAreaView className="flex-1 bg-white" edges={['top', 'bottom']}>
      <CompanyFormHeader title="معاينة الخدمة" onBack={() => router.back()} />
      <ScrollView contentContainerStyle={{ paddingHorizontal: 16, paddingTop: 20, gap: 12 }}>
        <Text className="font-cairo-medium text-[12px] text-[#A0A0A0]" style={{ lineHeight: 18, ...RTL }}>
          هذه معاينة لكيف ستظهر خدمتك للمستخدمين
        </Text>
        <Detail testID="office-service-preview-type" label="نوع الخدمة" value={draft.type} />
        <Detail testID="office-service-preview-title" label="عنوان الخدمة" value={draft.title} />
        <Detail testID="office-service-preview-description" label="الوصف" value={draft.description} />
      </ScrollView>

      {!added && (
        <View className="bg-white px-4 py-3">
          <TouchableOpacity
            testID="office-service-add"
            accessibilityRole="button"
            disabled={saving}
            activeOpacity={0.8}
            onPress={() => void add()}
            className="h-12 items-center justify-center rounded-[24px] bg-[#15304D] px-5"
          >
            {saving ? (
              <ActivityIndicator color="#FFFFFF" />
            ) : (
              <Text className="font-cairo-semibold text-[14px] text-white" style={{ lineHeight: 22 }}>
                إضافة الخدمة
              </Text>
            )}
          </TouchableOpacity>
        </View>
      )}

      <CompanySuccessSheet
        ref={successRef}
        title="تمت إضافة الخدمة بنجاح!"
        description="الخدمة الآن نشطة ومتاحة في ملفك العقاري. يمكن للمستخدمين تصفحها وبدء التواصل معك مباشرة عبر واتساب، الاتصال، أو المحادثات."
        primaryLabel="عرض الخدمة"
        onPrimary={() => {
          successRef.current?.dismiss();
          // The office's profile, as users see it
          if (officeId) router.replace(`/office/${officeId}` as never);
        }}
        secondaryLabel="العودة للرئيسية"
        onSecondary={() => {
          successRef.current?.dismiss();
          resetToIdentityHome('OFFICE');
        }}
      />
    </SafeAreaView>
  );
}
