import { Feather } from '@expo/vector-icons';
import { Image } from 'expo-image';
import { useState } from 'react';
import { Text, View } from 'react-native';

import type { IdentityType } from '@/shared/store/useAuthStore';
import { DEFAULT_AVATARS } from '@/shared/utils/defaultProfileImages';
import { LETTER_AVATAR, nameInitials } from '@/shared/utils/nameInitials';

interface AvatarProps {
  uri?: string | null;
  testID?: string;
  // Without a photo: this kind of account's picture (owner's artwork)
  type?: IdentityType;
  // …or, when the kind isn't known, the name's letters instead of the
  // person icon
  name?: string | null;
}

/**
 * Fills its parent container with either the given photo or, when none has
 * been uploaded yet, the default picture for its `type` (a company's, an
 * office's or a person's); without a type, letters or a person icon. Local,
 * never a third-party placeholder service (an unnecessary network dependency
 * that showed a plain gray box whenever that request was slow/blocked/down).
 * Caller controls size/rounding/border via the wrapping View, same as a raw
 * <Image> before.
 */
export default function Avatar({ uri, testID, name, type }: AvatarProps) {
  // The icon or letters scale with whatever size the caller gives the avatar
  const [iconSize, setIconSize] = useState(0);
  const initials = nameInitials(name);

  if (uri) {
    return (
      <Image
        testID={testID ? `${testID}-photo` : undefined}
        source={{ uri }}
        style={{ width: '100%', height: '100%' }}
        contentFit="cover"
        cachePolicy="memory-disk"
      />
    );
  }

  if (type) {
    return (
      <Image
        testID={testID ? `${testID}-default` : undefined}
        source={DEFAULT_AVATARS[type]}
        style={{ width: '100%', height: '100%' }}
        resizeMode="cover"
      />
    );
  }

  return (
    <View
      testID={testID ? `${testID}-fallback` : undefined}
      onLayout={(e) =>
        setIconSize(Math.round(Math.min(e.nativeEvent.layout.width, e.nativeEvent.layout.height) * 0.5))
      }
      style={{
        width: '100%',
        height: '100%',
        alignItems: 'center',
        justifyContent: 'center',
        // The app's gold behind a letter; the neutral grey behind the icon
        backgroundColor: initials ? LETTER_AVATAR.background : '#F1F5F9',
      }}
    >
      {iconSize > 0 &&
        (initials ? (
          <Text
            testID={testID ? `${testID}-initials` : undefined}
            numberOfLines={1}
            style={{
              fontFamily: 'Cairo_700Bold',
              fontSize: Math.round(iconSize * 0.8),
              lineHeight: Math.round(iconSize * 1.4),
              color: LETTER_AVATAR.letter,
              includeFontPadding: false,
            }}
          >
            {initials}
          </Text>
        ) : (
          <Feather name="user" size={iconSize} color="#94A3B8" />
        ))}
    </View>
  );
}
