import { Image } from 'expo-image';
import type { ReactNode } from 'react';
import { View } from 'react-native';

// Covers are uploaded at 3:1 (1500 × 500)
export const COVER_RATIO = 3;
const NAVY = '#15304D';

interface ProfileCoverProps {
  uri?: string | null;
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
 * Without one: the navy band at the card's usual height, as before.
 */
export default function ProfileCover({
  uri,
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
        uri || alwaysRatio
          ? { aspectRatio: COVER_RATIO, backgroundColor: NAVY }
          : { height: bandHeight, backgroundColor: NAVY }
      }
    >
      {uri ? (
        <Image
          testID={testID ? `${testID}-image` : undefined}
          source={{ uri }}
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
