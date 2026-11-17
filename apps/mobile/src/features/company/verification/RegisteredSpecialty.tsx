import { Feather } from '@expo/vector-icons';
import { Text, View } from 'react-native';

import { useAuthStore } from '@/shared/store/useAuthStore';

/**
 * The company's registered «التخصص» (sign-up / تعديل الملف). A verification
 * request is for it, never another (QA: a company registered for one could
 * be verified under another). null for older companies without one: they
 * still pick النشاط.
 */
export function useRegisteredSpecialty(): string | null {
  return (
    useAuthStore((s) => s.activeIdentity?.companyData?.specialty)?.trim() ||
    null
  );
}

/** The specialty shown fixed on the verification forms. */
export function LockedSpecialty({ specialty }: { specialty: string }) {
  return (
    <View className="w-full gap-2">
      <View
        testID="verification-specialty-locked"
        accessibilityState={{ disabled: true }}
        className="h-[46px] w-full flex-row items-center justify-between rounded-[8px] border border-[#ECECEC] bg-[#F5F7F9] px-3"
      >
        <Text
          numberOfLines={1}
          className="flex-1 font-cairo-regular text-[14px] text-[#111111]"
          style={{ writingDirection: 'rtl' }}
        >
          {specialty}
        </Text>
        <Feather name="lock" size={16} color="#6B6A6A" />
      </View>
      <Text
        className="font-cairo-regular text-[12px] text-[#6B6A6A]"
        style={{ writingDirection: 'rtl', lineHeight: 20 }}
      >
        التخصص المسجّل في حسابك. لتغييره عدّل التخصص من تعديل الملف.
      </Text>
    </View>
  );
}
