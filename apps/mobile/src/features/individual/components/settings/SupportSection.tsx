import { CallIcon, InfoIcon, ShowIcon } from '@/assets/icons/settings';
import MenuItem from '@/shared/components/ui/MenuItem';
import { t } from '@/shared/i18n';

import SettingsSection from './SettingsSection';

interface SupportSectionProps {
  onAbout: () => void;
  onFaq: () => void;
  onContact: () => void;
}

export default function SupportSection({
  onAbout,
  onFaq,
  onContact,
}: SupportSectionProps) {
  return (
    <SettingsSection title={t('more.menu.support')}>
      <MenuItem icon={InfoIcon} title={t('more.menu.about')} onPress={onAbout} />
      <MenuItem icon={ShowIcon} title={t('more.menu.faq')} onPress={onFaq} />
      <MenuItem icon={CallIcon} title={t('more.menu.contact')} onPress={onContact} />
    </SettingsSection>
  );
}
