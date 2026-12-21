import { Linking } from 'react-native';

import { t } from '@/shared/i18n';
import { showAlert } from '@/shared/utils/alert';

const MESSAGES = {
  camera: t('errors.permission.camera'),
  microphone:
    t('errors.permission.microphone'),
};

/**
 * A permission the phone will not ask for again: says what is needed and
 * offers the app's page in Settings, where it can be switched on.
 */
export function showPermissionDenied(what: keyof typeof MESSAGES) {
  showAlert(t('errors.permission.title'), MESSAGES[what], [
    { text: t('errors.permission.openSettings'), onPress: () => void Linking.openSettings() },
    { text: t('common.cancel'), style: 'cancel' },
  ]);
}
