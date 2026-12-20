import { Linking } from 'react-native';

import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

const MESSAGES = {
  camera: t('يجب السماح للتطبيق باستخدام الكاميرا لالتقاط صورة. يمكنك تفعيل ذلك من الإعدادات.'),
  microphone:
    t('يجب السماح للتطبيق باستخدام الميكروفون لتسجيل رسالة صوتية. يمكنك تفعيل ذلك من الإعدادات.'),
};

/**
 * A permission the phone will not ask for again: says what is needed and
 * offers the app's page in Settings, where it can be switched on.
 */
export function showPermissionDenied(what: keyof typeof MESSAGES) {
  showAlert(t('الإذن مطلوب'), MESSAGES[what], [
    { text: t('فتح الإعدادات'), onPress: () => void Linking.openSettings() },
    { text: t('إلغاء'), style: 'cancel' },
  ]);
}
