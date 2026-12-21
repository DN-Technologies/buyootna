import { DeviceIcon, HideIcon, LockIcon, LoginIcon } from '@/assets/icons/settings';
import MenuItem from '@/shared/components/ui/MenuItem';
import { t } from '@/shared/i18n';

import SettingsSection from './SettingsSection';

export default function AccountSecuritySection({
  onChangePassword,
  onDevices,
  onLoginMethod,
  onBlocked,
}: {
  onChangePassword: () => void;
  onDevices: () => void;
  onLoginMethod: () => void;
  // The accounts you blocked (Settings › «المحظورون»)
  onBlocked?: () => void;
}) {
  return (
    <SettingsSection title={t('more.settings.security')}>
      <MenuItem
        icon={LockIcon}
        title={t('more.menu.changePassword')}
        onPress={onChangePassword}
      />
      <MenuItem icon={DeviceIcon} title={t('more.menu.devices')} onPress={onDevices} />
      <MenuItem
        icon={LoginIcon}
        title={t('more.menu.loginMethod')}
        onPress={onLoginMethod}
      />
      {onBlocked && (
        <MenuItem icon={HideIcon} title={t('more.menu.blocked')} onPress={onBlocked} />
      )}
    </SettingsSection>
  );
}
