import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { Image } from 'expo-image';
import { useRouter } from 'expo-router';
import type { RefObject } from 'react';
import { TouchableOpacity, View } from 'react-native';

import HomeBar from '@/shared/components/home-bar/HomeBar';
import { CENTRE_SIZE } from '@/shared/components/home-bar/layout';
import { FLOATING } from '@/shared/components/ui/floating';
import { t } from '@/shared/i18n';

import HomeModeSwitch, { type HomeMode } from './HomeModeSwitch';

interface HomeTopBarProps {
  mode: HomeMode;
  onModeChange: (mode: HomeMode) => void;
  authSheetRef: RefObject<BottomSheetModal | null>;
  // A double tap on the photo
  onSwitchProfile: () => void;
}

/**
 * The individual home's top row: the avatar pill, the map in the middle, and
 * «الرئيسية» / «القصص» (see HomeBar).
 */
export default function HomeTopBar({
  mode,
  onModeChange,
  authSheetRef,
  onSwitchProfile,
}: HomeTopBarProps) {
  const router = useRouter();
  return (
    <View className="px-[16px]">
      <HomeBar
        authSheetRef={authSheetRef}
        onSwitchProfile={onSwitchProfile}
        centre={
          <TouchableOpacity
            testID="home-map-button"
            accessibilityRole="button"
            accessibilityLabel={t('discover.map.title')}
            activeOpacity={0.7}
            onPress={() => router.push('/map')}
            className="items-center justify-center rounded-full"
            style={[
              {
                width: CENTRE_SIZE,
                height: CENTRE_SIZE,
                borderWidth: 0.5,
                borderColor: '#C5A36D',
              },
              FLOATING,
            ]}
          >
            <Image
              source={require('@/assets/icons/home/topbar/map.svg')}
              style={{ width: 20, height: 20 }}
              contentFit="contain"
            />
          </TouchableOpacity>
        }
        modeSwitch={<HomeModeSwitch mode={mode} onChange={onModeChange} />}
      />
    </View>
  );
}
