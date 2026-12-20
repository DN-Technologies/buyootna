import { Share } from 'react-native';

import { t } from '@/shared/i18n';

import { providerLink, type ProviderType } from './siteLinks';

interface SharedProfile {
  // The profile's (identity) id
  id: string;
  type: ProviderType;
  name: string;
}

/**
 * The share sheet with a company's or office's invitation to follow it and
 * the link to its profile: the app for who has it, its web page otherwise.
 */
export async function shareProfile({ id, type, name }: SharedProfile): Promise<void> {
  try {
    await Share.share({
      title: name,
      message: t('تابع {{name}} على بيوتنا\n{{link}}', { name, link: providerLink(type, id) }),
    });
  } catch (error) {
    console.warn('Sharing the profile failed:', error);
  }
}
