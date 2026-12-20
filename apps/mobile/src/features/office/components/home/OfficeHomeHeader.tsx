import { View } from 'react-native';

import StudioModeSwitch, {
  type BusinessHomeMode,
} from '@/features/stories/studio/StudioModeSwitch';
import HomeBar from '@/shared/components/home-bar/HomeBar';

interface OfficeHomeHeaderProps {
  // A double tap on the logo: the profile switcher
  onSwitchProfile: () => void;
  mode: BusinessHomeMode;
  onModeChange: (mode: BusinessHomeMode) => void;
}

// The home pill (the logo, what's going on, chats and the bell) and
// «الرئيسية / الاستوديو»
export default function OfficeHomeHeader({
  onSwitchProfile,
  mode,
  onModeChange,
}: OfficeHomeHeaderProps) {
  return (
    <View className="pb-4 pt-[4px]">
      <HomeBar
        onSwitchProfile={onSwitchProfile}
        modeSwitch={<StudioModeSwitch mode={mode} onChange={onModeChange} />}
      />
    </View>
  );
}
