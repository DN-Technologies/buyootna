import { MaterialCommunityIcons } from '@expo/vector-icons';
import { TouchableOpacity } from 'react-native';

import { INTEREST_TEXT } from './strings';

// The story footer's glassy circle (StoryFooter's GLASS)
const GLASS = {
  borderWidth: 0.83,
  borderColor: '#FFFFFF',
  backgroundColor: 'rgba(255,255,255,0.1)',
} as const;

/** Business Stories C1: «مهتم» on someone else's story; gold once tapped. */
export default function InterestButton({ on, onPress }: { on: boolean; onPress: () => void }) {
  return (
    <TouchableOpacity
      testID="story-interest"
      onPress={onPress}
      activeOpacity={0.8}
      accessibilityRole="button"
      accessibilityState={{ selected: on }}
      accessibilityLabel={on ? INTEREST_TEXT.buttonOn : INTEREST_TEXT.button}
      className="size-11 items-center justify-center rounded-full"
      style={on ? { backgroundColor: '#C5A36D' } : GLASS}
    >
      <MaterialCommunityIcons name={on ? 'heart' : 'heart-outline'} size={22} color="#FFFFFF" />
    </TouchableOpacity>
  );
}
