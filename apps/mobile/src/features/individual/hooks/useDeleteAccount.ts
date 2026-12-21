import { useNavigationContainerRef } from 'expo-router';

import { settingsService } from '@/shared/api/settings.service';
import { t } from '@/shared/i18n';
import {
  resetToIdentityHome,
  resetToSignedOut,
} from '@/shared/navigation/getIdentityHomeRoute';
import { resetToProfileHome } from '@/shared/navigation/resetToProfileHome';
import { Identity, useAuthStore } from '@/shared/store/useAuthStore';
import { showAlert } from '@/shared/utils/alert';
import { getApiErrorMessage } from '@/shared/utils/getApiErrorMessage';

/** "ملف الشركة «البنيان»" for the profile being removed. */
export function profileLabel(identity: Identity): string {
  if (identity.type === 'COMPANY') {
    const name = identity.companyData?.name?.trim();
    return name ? t('more.delete.companyNamed', { name }) : t('more.delete.companyProfile');
  }
  if (identity.type === 'OFFICE') {
    const name = identity.officeData?.name?.trim();
    return name ? t('more.delete.officeNamed', { name }) : t('more.delete.officeProfile');
  }
  return t('more.delete.personalProfile');
}

/**
 * Asks for confirmation, then deletes the account and signs out. With more
 * than one profile on the account it first asks which: the profile in use
 * only (the others stay, under the same login) or the whole account.
 */
export function useDeleteAccount() {
  const navigationRef = useNavigationContainerRef();

  const confirmWholeAccount = () => {
    showAlert(
      t('more.delete.title'),
      t('more.delete.body'),
      // «حذف» first, «إلغاء» under it (owner)
      [
        {
          text: t('more.delete.delete'),
          style: 'destructive',
          onPress: async () => {
            try {
              await settingsService.deleteAccount();
              await useAuthStore.getState().logout();
              // Nothing of the account's screens left beneath (QA: the
              // company's layout stayed until a restart)
              resetToSignedOut();
            } catch (error) {
              console.error(error);
              showAlert(t('common.error'), t('more.delete.failed'));
            }
          },
        },
        { text: t('common.cancel'), style: 'cancel' },
      ],
    );
  };

  // The session belongs to the profile in use, so it moves to another
  // profile first; if the removal is refused it moves back.
  const deleteProfile = async (profile: Identity, next: Identity) => {
    const { switchIdentity, removeIdentity } = useAuthStore.getState();
    try {
      await switchIdentity(next.id);
    } catch (error) {
      console.error(error);
      showAlert(t('common.error'), t('more.delete.profileFailed'));
      return;
    }
    try {
      await settingsService.deleteIdentity(profile.id);
    } catch (error) {
      console.error(error);
      await switchIdentity(profile.id).catch(() => undefined);
      showAlert(
        t('more.delete.profileFailedTitle'),
        getApiErrorMessage(error, t('more.delete.profileFailed')),
      );
      return;
    }
    removeIdentity(profile.id);
    // Settings sits over the deleted profile's tabs: reset to the next
    // profile's home in one step, leaving none of its screens behind
    if (!resetToProfileHome(navigationRef, next.type)) {
      resetToIdentityHome(next.type);
    }
  };

  const confirmProfile = (profile: Identity, next: Identity) => {
    showAlert(
      t('more.delete.deleteNamed', { profile: profileLabel(profile) }),
      t('more.delete.profileBody'),
      // «حذف» first, «إلغاء» under it, as the other choices here (owner)
      [
        {
          text: t('more.delete.delete'),
          style: 'destructive',
          onPress: () => void deleteProfile(profile, next),
        },
        { text: t('common.cancel'), style: 'cancel' },
      ],
    );
  };

  return () => {
    const { activeIdentity, identities } = useAuthStore.getState();
    const others = (identities ?? []).filter((i) => i.id !== activeIdentity?.id);
    if (!activeIdentity || others.length === 0) {
      confirmWholeAccount();
      return;
    }
    // Back to the personal profile when there is one
    const next = others.find((i) => i.type === 'INDIVIDUAL') ?? others[0];
    showAlert(
      t('more.settings.deleteAccount'),
      t('more.delete.choiceBody', { profile: profileLabel(activeIdentity) }),
      [
        {
          text: t('more.delete.onlyThisProfile'),
          style: 'destructive',
          onPress: () => confirmProfile(activeIdentity, next),
        },
        {
          text: t('more.delete.wholeAccount'),
          style: 'destructive',
          onPress: confirmWholeAccount,
        },
        { text: t('common.cancel'), style: 'cancel' },
      ],
    );
  };
}
