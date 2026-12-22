import { useRouter } from 'expo-router';

import { useIdentity } from '@/shared/hooks/auth/useIdentity';
import { useFeatureFlag } from '@/shared/hooks/config/useFeatureFlag';
import { t } from '@/shared/i18n';
import { shareProfile } from '@/shared/utils/helpers/shareProfile';

import type { BusinessType } from './hubItems';
import type { HubShortcut } from './HubShortcuts';
import { HUB_TEXT } from './strings';

/**
 * «اختصارات»: «قائمة العملاء» (a company's always; an office's only with
 * Business Stories, as in «المزيد») and «مشاركة ملفي». `close` shuts the
 * panel: before leaving for the list, and after the share sheet (iOS shows
 * it over the panel, which must stay until it's gone).
 */
export function useHubShortcuts(type: BusinessType, close: () => void): HubShortcut[] {
  const router = useRouter();
  const { activeIdentity, displayName } = useIdentity();
  const officeClients = useFeatureFlag('business-stories');

  const shortcuts: HubShortcut[] = [];
  if (type === 'COMPANY' || officeClients) {
    shortcuts.push({
      key: 'clients',
      label: HUB_TEXT.clients,
      icon: 'users',
      onPress: () => {
        close();
        router.push('/company-clients' as never);
      },
    });
  }
  if (activeIdentity) {
    shortcuts.push({
      key: 'share',
      label: HUB_TEXT.share,
      icon: 'share-2',
      onPress: () => {
        void shareProfile({
          id: activeIdentity.id,
          type,
          name: displayName || (type === 'OFFICE' ? t('officeApp.more.office') : t('auth.accountType.company')),
        }).finally(close);
      },
    });
  }
  return shortcuts;
}
