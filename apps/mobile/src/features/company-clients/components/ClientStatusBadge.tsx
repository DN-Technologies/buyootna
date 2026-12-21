import { Text, View } from 'react-native';

import type { ClientStatus } from '@/shared/api/companyClients.service';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import { STATUS_BADGE } from '../constants';

// نشط / مميز / خارج التطبيق: a 20px pill
export default function ClientStatusBadge({
  status,
  size = 12,
}: {
  status: ClientStatus;
  size?: number;
}) {
  const badge = STATUS_BADGE[status];
  return (
    <View
      testID={`client-status-${status}`}
      className="h-5 items-center justify-center rounded-[10px] px-2"
      style={{ backgroundColor: badge.bg }}
    >
      <Text
        className="font-cairo-semibold"
        style={{ ...TEXT_DIR, color: badge.fg, fontSize: size, lineHeight: size * 1.3 }}
      >
        {badge.label}
      </Text>
    </View>
  );
}
