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
