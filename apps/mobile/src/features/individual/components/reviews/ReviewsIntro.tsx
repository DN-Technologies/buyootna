import { Text } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

export default function ReviewsIntro() {
  return (
    <Text
      className="mt-4 px-5 text-center font-cairo text-[14px] text-[#111]"
      style={TEXT_DIR}
    >
      تابع آراء العملاء عنك وعن خدماتك.
    </Text>
  );
}
