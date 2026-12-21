import { useEffect } from 'react';
import { Text, View } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

interface StoryToastProps {
  message: string | null;
  bottom: number;
  onHide: () => void;
}

/**
 * A short message inside the story viewer («تم إرسال البلاغ…», errors):
 * the app's alert would open behind the full-screen story (QA).
 */
export default function StoryToast({ message, bottom, onHide }: StoryToastProps) {
  useEffect(() => {
    if (!message) return;
    const timer = setTimeout(onHide, 2800);
    return () => clearTimeout(timer);
  }, [message, onHide]);

  if (!message) return null;
  return (
    <View
      pointerEvents="none"
      testID="story-toast"
      className="absolute left-4 right-4 items-center"
      style={{ bottom }}
    >
      <View className="rounded-full bg-[#2B2B2E]/95 px-4 py-2.5">
        <Text
          className="font-cairo-medium text-[14px] text-white"
          style={TEXT_DIR}
        >
          {message}
        </Text>
      </View>
    </View>
  );
}
