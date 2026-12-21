import {
  HideAdIcon,
  HideIcon,
  InfoIcon,
  ShowIcon,
} from '@/assets/icons/settings';
import type { SettingsPatch } from '@/features/individual/hooks/useUserSettings';
import { t } from '@/shared/i18n';

import SettingsSection from './SettingsSection';
import SettingsSwitchItem from './SettingsSwitchItem';

interface PrivacySettingsSectionProps {
  showPhone: boolean;
  showWhatsapp: boolean;
  hideActivity: boolean;
  hideOfficeAds: boolean;
  onChange: (patch: SettingsPatch) => void;
}

export default function PrivacySettingsSection({
  showPhone,
  showWhatsapp,
  hideActivity,
  hideOfficeAds,
  onChange,
}: PrivacySettingsSectionProps) {
  return (
    <SettingsSection title={t('more.settings.privacy')}>
      <SettingsSwitchItem
        testID="switch-phone"
        icon={InfoIcon}
        title={t('more.settings.showPhone')}
        value={showPhone}
        onValueChange={(value) => onChange({ showPhone: value })}
      />
      <SettingsSwitchItem
        testID="switch-whatsapp"
        icon={ShowIcon}
        title={t('more.settings.showWhatsapp')}
        value={showWhatsapp}
        onValueChange={(value) => onChange({ showWhatsapp: value })}
      />
      <SettingsSwitchItem
        testID="switch-activity"
        icon={HideIcon}
        title={t('more.settings.hideActivity')}
        value={hideActivity}
        onValueChange={(value) => onChange({ hideActivity: value })}
      />
      <SettingsSwitchItem
        testID="switch-office-ads"
        icon={HideAdIcon}
        title={t('more.settings.hideOfficeAds')}
        value={hideOfficeAds}
        onValueChange={(value) => onChange({ hideOfficeAds: value })}
      />
    </SettingsSection>
  );
}
