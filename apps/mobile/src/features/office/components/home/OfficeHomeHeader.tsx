import { View } from 'react-native';

import StudioModeSwitch, {
  type BusinessHomeMode,
} from '@/features/stories/studio/StudioModeSwitch';
import BusinessHomeBar from '@/shared/components/business-hub/BusinessHomeBar';
import type { BusinessHubProps } from '@/shared/components/business-hub/BusinessHub';

interface OfficeHomeHeaderProps {
  // A double tap on the logo: the profile switcher
  onSwitchProfile: () => void;
  mode: BusinessHomeMode;
  onModeChange: (mode: BusinessHomeMode) => void;
  // «مركز العمل» (behind business-hub): what the home already loaded
  hub: BusinessHubProps;
}

// The home pill (the logo, what's going on, chats and the bell) and
// «الرئيسية / الاستوديو»
export default function OfficeHomeHeader({
  onSwitchProfile,
  mode,
  onModeChange,
  hub,
}: OfficeHomeHeaderProps) {
  return (
    <View className="pb-4 pt-[4px]">
      <BusinessHomeBar
        hub={hub}
        onSwitchProfile={onSwitchProfile}
        modeSwitch={<StudioModeSwitch mode={mode} onChange={onModeChange} />}
      />
    </View>
  );
}
