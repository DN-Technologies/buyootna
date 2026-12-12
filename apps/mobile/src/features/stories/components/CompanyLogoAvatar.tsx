import { Image } from 'expo-image';
import { View } from 'react-native';

import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';

import type { ProviderStoryRing } from '../hooks/useProviderStoryRing';
import StoryRing from './StoryRing';

interface CompanyLogoAvatarProps {
  name: string;
  // A URL from the API, or a bundled image on the mock cards
  logoUrl?: string | number | null;
  ring?: ProviderStoryRing | null;
  size?: number;
  testID?: string;
}

/**
 * A company's logo on a card, as a rounded rectangle (owner: logos are
 * usually wide, a circle cut them): inside its story ring while it has live
 * stories (tapping that opens them), otherwise plain and part of the card.
 * The same size either way, so a ring never moves the card's layout.
 */
export default function CompanyLogoAvatar({
  name,
  logoUrl,
  ring,
  size = 64,
  testID,
}: CompanyLogoAvatarProps) {
  if (ring) {
    return (
      <StoryRing
        testID={testID}
        author={{
          name,
          type: 'COMPANY',
          logoUrl: typeof logoUrl === 'string' && logoUrl ? logoUrl : null,
        }}
        hasUnseen={ring.hasUnseen}
        partial={ring.partial}
        size={size}
        shape="rounded"
        onPress={ring.onPress}
      />
    );
  }

  return (
    <View
      testID={testID}
      className="items-center justify-center overflow-hidden bg-[#FBEFCD]"
      style={{ width: size, height: size, borderRadius: Math.round(size * 0.22) }}
    >
      <Image
        testID={testID && !logoUrl ? `${testID}-default` : undefined}
        source={
          !logoUrl
            ? DEFAULT_AVATARS.COMPANY
            : typeof logoUrl === 'string'
              ? { uri: logoUrl }
              : logoUrl
        }
        contentFit="cover"
        style={{ width: '100%', height: '100%' }}
      />
    </View>
  );
}
