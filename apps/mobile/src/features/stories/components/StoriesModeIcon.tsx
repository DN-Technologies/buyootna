import { Image } from 'expo-image';

import { useStoriesIndicator } from '../hooks/useStoriesIndicator';
import StoriesNewIcon from './StoriesNewIcon';

interface StoriesModeIconProps {
  // «القصص» is showing (counts as a visit)
  open: boolean;
}

/**
 * «القصص»'s icon in the home's switch: the plain dashed circle, or, with
 * stories not yet watched, the green ring (animated when some are new since
 * the last visit). Behind the `stories-new-indicator` flag.
 */
export default function StoriesModeIcon({ open }: StoriesModeIconProps) {
  const state = useStoriesIndicator(open);
  if (state === 'none') {
    return (
      <Image
        testID="stories-plain-icon"
        source={require('@/assets/icons/home/topbar/circle-dashed.svg')}
        style={{ width: 18, height: 18 }}
        contentFit="contain"
      />
    );
  }
  return <StoriesNewIcon state={state} />;
}
