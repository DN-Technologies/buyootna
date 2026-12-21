import { Text } from 'react-native';

import { t } from '@/shared/i18n';

export default function MoreScreenFooter() {
  return (
    <Text className="mt-6 text-center font-cairo-medium text-xs text-[#6B6A6A]">
      {t('more.madeBy')}
    </Text>
  );
}
