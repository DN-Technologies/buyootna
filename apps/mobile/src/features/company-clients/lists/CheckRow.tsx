import { MaterialCommunityIcons } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import Avatar from '@/shared/components/ui/Avatar';
import { TEXT_DIR } from '@/shared/utils/rtlText';

interface Props {
  testID: string;
  title: string;
  subtitle?: string;
  checked: boolean;
  onPress: () => void;
  disabled?: boolean;
  // A client's photo; a list shows its colour dot instead
  avatar?: { uri: string | null; name: string };
  color?: string | null;
  // Business Stories A4 «استثناء»: a red box with a minus
  tone?: 'gold' | 'exclude';
}

/** A row's height, for the sheets' scroll areas (they size the sheet). */
export const CHECK_ROW_HEIGHT = 56;

/** A row with a gold check box, for picking clients or lists. */
export default function CheckRow({
  testID,
  title,
  subtitle,
  checked,
  onPress,
  disabled = false,
  avatar,
  color,
  tone = 'gold',
}: Props) {
  const exclude = tone === 'exclude';
  return (
    <TouchableOpacity
      testID={testID}
      activeOpacity={0.7}
      disabled={disabled}
      onPress={onPress}
      accessibilityRole="checkbox"
      accessibilityState={{ checked, disabled }}
      className="flex-row items-center gap-3"
      style={{ height: CHECK_ROW_HEIGHT }}
    >
      {avatar ? (
        <View className="h-9 w-9 overflow-hidden rounded-full">
          <Avatar uri={avatar.uri} name={avatar.name} />
        </View>
      ) : (
        <View
          className="h-3 w-3 rounded-full"
          style={{ backgroundColor: color ?? '#C5A36D' }}
        />
      )}
      <View className="flex-1">
        <Text
          numberOfLines={1}
          className="font-cairo-medium text-[15px] text-[#111111]"
          style={TEXT_DIR}
        >
          {title}
        </Text>
        {!!subtitle && (
          <Text
            className="font-cairo text-[12px] text-[#6B6A6A]"
            style={TEXT_DIR}
          >
            {subtitle}
          </Text>
        )}
      </View>
      <MaterialCommunityIcons
        name={
          checked ? (exclude ? 'minus-box' : 'checkbox-marked') : 'checkbox-blank-outline'
        }
        size={24}
        color={checked ? (exclude ? '#DC2626' : '#C5A36D') : '#A6A6A6'}
      />
    </TouchableOpacity>
  );
}
