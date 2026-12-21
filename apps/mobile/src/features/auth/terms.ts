import { create } from 'zustand';

import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

/**
 * «شروط الاستخدام و سياسة الخصوصية» on the sign-up screens (App Store
 * Guideline 1.2: the terms are agreed to before registering). One tick for
 * a visit; it starts unticked each time the app opens.
 */
interface TermsAgreementState {
  accepted: boolean;
  setAccepted: (accepted: boolean) => void;
}

export const useTermsAgreement = create<TermsAgreementState>((set) => ({
  accepted: false,
  setAccepted: (accepted) => set({ accepted }),
}));

/**
 * Whether sign-up may go on: true once the terms are ticked, otherwise
 * says why and returns false.
 */
export function requireTermsAccepted(): boolean {
  if (useTermsAgreement.getState().accepted) return true;
  showAlert(
    t('auth.terms.agreeTitle'),
    t('auth.terms.agreeBody'),
  );
  return false;
}
