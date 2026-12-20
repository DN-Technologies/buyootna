import type { ImageSourcePropType } from 'react-native';

import type { IdentityType } from '@/shared/store/useAuthStore';

/** The owner's artwork for a profile with no photo: gold, blue, grey. */
export const DEFAULT_AVATARS: Record<IdentityType, ImageSourcePropType> = {
  COMPANY: require('@/assets/images/default-profile/avatar-company.jpg'),
  OFFICE: require('@/assets/images/default-profile/avatar-office.jpg'),
  INDIVIDUAL: require('@/assets/images/default-profile/avatar-individual.jpg'),
  // No artwork of its own yet: a provider is one person, as an individual
  PROVIDER: require('@/assets/images/default-profile/avatar-individual.jpg'),
};

/** …and with no cover (3:1), naming the account: «بيوتنا — حساب شركة». */
export const DEFAULT_COVERS: Record<IdentityType, ImageSourcePropType> = {
  COMPANY: require('@/assets/images/default-profile/cover-company.jpg'),
  OFFICE: require('@/assets/images/default-profile/cover-office.jpg'),
  INDIVIDUAL: require('@/assets/images/default-profile/cover-individual.jpg'),
  PROVIDER: require('@/assets/images/default-profile/cover-individual.jpg'),
};

/** An API's `role` / `type` text as an account type; undefined if it isn't. */
export const asIdentityType = (value?: string | null): IdentityType | undefined =>
  value === 'COMPANY' ||
  value === 'OFFICE' ||
  value === 'INDIVIDUAL' ||
  value === 'PROVIDER'
    ? value
    : undefined;
