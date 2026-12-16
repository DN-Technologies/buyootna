import { router } from 'expo-router';

/**
 * «عرض الخدمة» after «إضافة خدمة»: the form closes, then the office's profile
 * opens over the screen the form came from, so back returns there. QA (High):
 * router.replace from the form (inside the office's tabs) replaced the whole
 * office group at the root, leaving the profile alone with nowhere to go back.
 */
export function showOfficeProfileAfterService(officeId: string) {
  if (router.canGoBack()) router.back();
  router.push(`/office/${officeId}` as never);
}
