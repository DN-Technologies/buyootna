import { useRef, useState } from 'react';
import { useWindowDimensions, type View } from 'react-native';

import { LAYOUT_DIR } from '@/shared/utils/rtlText';

/**
 * Where the quick view opens: under the pill, on its side of the screen.
 * Measured as the pill is laid out, and again on opening.
 */
export function useQuickViewAnchor() {
  const pillRef = useRef<View>(null);
  const { width: screenWidth } = useWindowDimensions();
  const [anchor, setAnchor] = useState({ top: 0, inset: 0 });

  const measure = () =>
    pillRef.current?.measureInWindow?.((x, y, width, height) =>
      setAnchor({
        top: y + height + 8,
        // From the screen's start edge: the right in Arabic
        inset: Math.max(0, LAYOUT_DIR === 'rtl' ? screenWidth - x - width : x),
      }),
    );

  return { pillRef, anchor, measure };
}
