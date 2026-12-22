import { useCallback, useMemo } from 'react';

import { t } from '@/shared/i18n';
import {
  getIdentityAvatarUrl,
  getIdentityDisplayName,
  Identity,
  IdentityType,
  isVerifiedIdentity,
  useAuthStore,
} from '@/shared/store/useAuthStore';

export function useIdentity() {
  const {
    activeIdentity,
    identities,
    switchIdentity,
    addIdentity,
    removeIdentity,
    updateActiveIdentity,
  } = useAuthStore();

  // Computed values
  const displayName = useMemo(
    () => getIdentityDisplayName(activeIdentity),
    [activeIdentity]
  );

  const avatarUrl = useMemo(
    () => getIdentityAvatarUrl(activeIdentity),
    [activeIdentity]
  );

  const isVerified = useMemo(
    () => isVerifiedIdentity(activeIdentity),
    [activeIdentity]
  );

  // Type checks
  const isIndividual = activeIdentity?.type === 'INDIVIDUAL';
  const isCompany = activeIdentity?.type === 'COMPANY';
  const isOffice = activeIdentity?.type === 'OFFICE';
  const isProvider = activeIdentity?.type === 'PROVIDER';
  const isBusiness = isCompany || isOffice;

  // Identity counts by type
  const identityCounts = useMemo(() => {
    const counts = {
      individual: 0,
      company: 0,
      office: 0,
      provider: 0,
      total: identities.length,
    };

    identities.forEach((identity) => {
      switch (identity.type) {
        case 'INDIVIDUAL':
          counts.individual++;
          break;
        case 'COMPANY':
          counts.company++;
          break;
        case 'OFFICE':
          counts.office++;
          break;
        case 'PROVIDER':
          counts.provider++;
          break;
      }
    });

    return counts;
  }, [identities]);

  // Check if user can create more identities of a specific type
  const canCreateIdentity = useCallback(
    (type: IdentityType) => {
      // One individual, one company and one office per account (the API
      // refuses a second of any type)
      const count = {
        INDIVIDUAL: identityCounts.individual,
        COMPANY: identityCounts.company,
        OFFICE: identityCounts.office,
        PROVIDER: identityCounts.provider,
      }[type];
      return count === 0;
    },
    [identityCounts]
  );

  // Get identities grouped by type
  const identitiesByType = useMemo(() => {
    const grouped: Record<IdentityType, Identity[]> = {
      INDIVIDUAL: [],
      COMPANY: [],
      OFFICE: [],
      PROVIDER: [],
    };

    identities.forEach((identity) => {
      // A type this app doesn't know yet is left out, never a crash
      grouped[identity.type]?.push(identity);
    });

    return grouped;
  }, [identities]);

  // Get identity display name helper
  const getDisplayName = useCallback(
    (identity: Identity) => getIdentityDisplayName(identity),
    []
  );

  // Get identity avatar URL helper
  const getAvatarUrl = useCallback(
    (identity: Identity) => getIdentityAvatarUrl(identity),
    []
  );

  // Get identity type label in Arabic
  const getTypeLabel = useCallback((type: IdentityType) => {
    switch (type) {
      case 'INDIVIDUAL':
        return t('auth.accountType.individual');
      case 'COMPANY':
        return t('auth.accountType.company');
      case 'OFFICE':
        return t('discover.category.office');
      case 'PROVIDER':
        return t('chat.provider');
      default:
        return '';
    }
  }, []);

  // Get identity type badge color
  const getTypeBadgeColor = useCallback((type: IdentityType) => {
    switch (type) {
      case 'INDIVIDUAL':
        return '#6B7280'; // gray
      case 'COMPANY':
        return '#2563EB'; // blue
      case 'OFFICE':
        return '#059669'; // green
      case 'PROVIDER':
        return '#C5A36D'; // gold
      default:
        return '#6B7280';
    }
  }, []);

  return {
    // State
    activeIdentity,
    identities,
    displayName,
    avatarUrl,
    isVerified,

    // Type checks
    isIndividual,
    isCompany,
    isOffice,
    isProvider,
    isBusiness,

    // Counts
    identityCounts,
    hasMultipleIdentities: identities.length > 1,

    // Grouped identities
    identitiesByType,

    // Actions
    switchIdentity,
    addIdentity,
    removeIdentity,
    updateActiveIdentity,
    canCreateIdentity,

    // Helpers
    getDisplayName,
    getAvatarUrl,
    getTypeLabel,
    getTypeBadgeColor,
  };
}
