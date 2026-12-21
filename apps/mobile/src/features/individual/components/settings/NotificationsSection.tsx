import { NotificationIcon } from '@/assets/icons/settings';
import MenuItem from '@/shared/components/ui/MenuItem';
import { t } from '@/shared/i18n';

import SettingsSection from './SettingsSection';

export default function NotificationsSection({
  onNotifications,
}: {
  onNotifications: () => void;
}) {
  return (
    <SettingsSection title={t('more.menu.notificationsShort')}>
      <MenuItem
        icon={NotificationIcon}
        title={t('more.menu.notifications')}
        onPress={onNotifications}
      />
    </SettingsSection>
  );
}
