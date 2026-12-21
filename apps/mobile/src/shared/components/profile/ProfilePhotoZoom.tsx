import type { ReactNode } from 'react';
import { TouchableOpacity } from 'react-native';

import { useImageViewer } from '@/shared/components/media/ImageViewer';
import { t } from '@/shared/i18n';
import { isRealPhoto } from '@/shared/utils/realPhoto';

interface ProfilePhotoZoomProps {
  uri?: string | null;
  // The photo has another action (a story ring): it keeps the tap
  disabled?: boolean;
  // The photo as the card draws it; fills the same box
  children: ReactNode;
}

/**
 * A profile's photo or logo that opens full screen when tapped (client
 * request). Goes inside the card's sized, rounded box. Without a real photo
 * the children are drawn as they are: no tap, not announced as a button.
 */
export default function ProfilePhotoZoom({
  uri,
  disabled = false,
  children,
}: ProfilePhotoZoomProps) {
  const { open, viewer } = useImageViewer();

  return (
    <>
      {!disabled && isRealPhoto(uri) ? (
        <TouchableOpacity
          testID="profile-photo-zoom"
          accessibilityRole="button"
          accessibilityLabel={t('profile.zoomPhoto')}
          activeOpacity={0.8}
          onPress={() => open([uri])}
          style={{ width: '100%', height: '100%' }}
        >
          {children}
        </TouchableOpacity>
      ) : (
        children
      )}
      {/* Outside the condition: stories that load while the photo is open
          don't close it */}
      {viewer}
    </>
  );
}
