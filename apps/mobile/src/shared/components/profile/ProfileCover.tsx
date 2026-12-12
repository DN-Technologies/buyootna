import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';

import type { IdentityType } from '@/shared/store/useAuthStore';
import { DEFAULT_COVERS } from '@/shared/utils/defaultProfileImages';

// Covers are uploaded at 3:1 (1500 × 500)
export const COVER_RATIO = 3;
const NAVY = '#15304D';

interface ProfileCoverProps {
  uri?: string | null;
  // Without a cover: this kind of account's picture (owner's artwork)
  type?: IdentityType;
  // The band's height without a cover (as each card had it)
  bandHeight: number;
  testID?: string;
  // Always the 3:1 shape, even without a cover (edit profile shows where
  // it will go; QA: at the band's height the empty picker was 0 tall)
  alwaysRatio?: boolean;
  // What sits on it (the public profiles' logo badge)
  children?: ReactNode;
}

/**
 * A company's or office's cover (owner: a photo instead of the navy band).
 * With a cover: full width at 3:1, the navy band showing until it loads.
 * Without one: its `type`'s default cover at 3:1, or, with no type, the navy
 * band at the card's usual height.
 */
export default function ProfileCover({
  uri,
  type,
  bandHeight,
  testID,
  alwaysRatio = false,
  children,
}: ProfileCoverProps) {
  return (
    <View
      testID={testID}
      className="relative w-full"
      style={
        uri || type || alwaysRatio
          ? { aspectRatio: COVER_RATIO, backgroundColor: NAVY }
          : { height: bandHeight, backgroundColor: NAVY }
      }
    >
      {uri || type ? (
        <Image
          testID={testID ? `${testID}-image` : undefined}
          source={uri ? { uri } : DEFAULT_COVERS[type!]}
          contentFit="cover"
          cachePolicy="memory-disk"
          transition={200}
          style={{ position: 'absolute', top: 0, left: 0, right: 0, bottom: 0 }}
        />
      ) : null}
      {children}
    </View>
  );
}
