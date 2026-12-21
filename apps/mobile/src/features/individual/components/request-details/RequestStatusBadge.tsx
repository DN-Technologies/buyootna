import { Text, View } from 'react-native';

import type { RequestStatus } from '@/features/company/components/requests/types';
import { t } from '@/shared/i18n';

// Figma "states" tag: 20px, Almarai 13, one square corner
const BADGES: Record<
  RequestStatus,
  { label: string; bg: string; fg: string; squareCorner: 'bl' | 'br' }
> = {
  pending: { label: t('activity.requests.status.pending'), bg: '#FFF9DA', fg: '#B97500', squareCorner: 'bl' },
  responded: { label: t('activity.requests.status.replied'), bg: '#EFF8FF', fg: '#1849A9', squareCorner: 'bl' },
  accepted: { label: t('activity.requests.status.acceptedShort'), bg: '#E1EFEC', fg: '#15A72B', squareCorner: 'bl' },
  rejected: { label: t('activity.requests.status.rejected'), bg: '#FFEBEB', fg: '#9C1E28', squareCorner: 'br' },
};

export default function RequestStatusBadge({
  status,
  label,
}: {
  status: RequestStatus;
  // Overrides the text (e.g. the section tag that stays "تم الرد")
  label?: string;
}) {
  const badge = BADGES[status] ?? BADGES.pending;
  return (
    <View
      testID="request-status-badge"
      className="h-5 items-center justify-center px-[10px]"
      style={{
        backgroundColor: badge.bg,
        borderTopLeftRadius: 8,
        borderTopRightRadius: 8,
        borderBottomLeftRadius: badge.squareCorner === 'bl' ? 0 : 8,
        borderBottomRightRadius: badge.squareCorner === 'br' ? 0 : 8,
      }}
    >
      {/* Negative spacing wraps the last letter on Android */}
      <Text
        numberOfLines={1}
        textBreakStrategy="simple"
        className="px-0.5 font-almarai-regular text-[13px] leading-[16px]"
        style={{ color: badge.fg }}
      >
        {label ?? badge.label}
      </Text>
    </View>
  );
}
