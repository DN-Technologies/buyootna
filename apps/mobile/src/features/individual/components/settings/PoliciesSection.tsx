import { PrivacyIcon, TermsIcon } from '@/assets/icons/settings';
import MenuItem from '@/shared/components/ui/MenuItem';
import { t } from '@/shared/i18n';

import SettingsSection from './SettingsSection';

export default function PoliciesSection({
  onPrivacy,
  onTerms,
}: {
  onPrivacy: () => void;
  onTerms: () => void;
}) {
  return (
    <SettingsSection title={t('more.menu.policies')}>
      <MenuItem icon={PrivacyIcon} title={t('auth.terms.privacyPolicy')} onPress={onPrivacy} />
      <MenuItem icon={TermsIcon} title={t('more.menu.terms')} onPress={onTerms} />
    </SettingsSection>
  );
}
