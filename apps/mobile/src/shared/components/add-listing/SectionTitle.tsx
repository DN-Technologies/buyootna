import { Text } from 'react-native';

import { TEXT_DIR } from '@/shared/utils/rtlText';

/** A form section heading, e.g. معلومات العقار. */
export default function SectionTitle({ children }: { children: string }) {
  return (
    <Text
      className="font-cairo-semibold text-lg text-black"
      style={TEXT_DIR}
    >
      {children}
    </Text>
  );
}
