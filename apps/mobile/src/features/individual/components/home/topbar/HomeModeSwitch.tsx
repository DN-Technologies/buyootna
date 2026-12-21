import { Image } from 'expo-image';

import StoriesModeIcon from '@/features/stories/components/StoriesModeIcon';
import ModeSwitch from '@/shared/components/ui/ModeSwitch';
import { t } from '@/shared/i18n';

export type HomeMode = 'home' | 'stories';

interface HomeModeSwitchProps {
  mode: HomeMode;
  onChange: (mode: HomeMode) => void;
}

const homeMode = {
  id: 'home' as const,
  label: t('discover.mode.home'),
  icon: (
    <Image
      source={require('@/assets/icons/home/topbar/home.svg')}
      // The house sits in a 16pt square, the circle fills its 18
      style={{ width: 14.133, height: 14.133 }}
      contentFit="contain"
    />
  ),
};

/**
 * «الرئيسية» / «القصص» on the individual home. «القصص»'s icon lights up with
 * new stories (StoriesModeIcon).
 */
export default function HomeModeSwitch({ mode, onChange }: HomeModeSwitchProps) {
  return (
    <ModeSwitch
      testID="home-mode-switch"
      // In reading order: «الرئيسية» on the right
      modes={[
        homeMode,
        {
          id: 'stories' as const,
          label: t('discover.mode.stories'),
          icon: <StoriesModeIcon open={mode === 'stories'} />,
        },
      ]}
      value={mode}
      onChange={onChange}
    />
  );
}
