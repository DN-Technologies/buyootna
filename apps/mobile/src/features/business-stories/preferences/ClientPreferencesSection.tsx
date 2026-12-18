import { useRouter } from 'expo-router';
import { Text, TouchableOpacity, View } from 'react-native';

import SharedAlertCard, { SharedBadge } from './SharedAlertCard';
import { PREFS_TEXT } from './strings';
import { preferenceRows } from './summary';
import { useClientPreferences } from './usePreferences';

/**
 * Business Stories D1 on a client's page: what the business noted the
 * client wants («تعديل» opens the form), and, while the client shares them,
 * their saved searches marked «شاركها العميل».
 */
export default function ClientPreferencesSection({ clientId }: { clientId: string }) {
  const router = useRouter();
  const { data } = useClientPreferences(clientId);
  if (!data) return null;
  const rows = data.recorded ? preferenceRows(data.recorded) : [];
  const openForm = () => router.push(`/client-preferences/${clientId}` as never);

  return (
    <View testID="client-preferences" className="gap-3 px-4">
      <View className="flex-row items-center justify-between">
        <Text
          style={{ writingDirection: 'rtl' }}
          className="font-cairo-bold text-[16px] text-[#111111]"
        >
          {PREFS_TEXT.section}
        </Text>
        <TouchableOpacity testID="client-preferences-edit" activeOpacity={0.7} onPress={openForm}>
          <Text
            style={{ writingDirection: 'rtl' }}
            className="font-cairo-semibold text-[14px] text-[#C5A36D]"
          >
            {rows.length ? PREFS_TEXT.edit : PREFS_TEXT.record}
          </Text>
        </TouchableOpacity>
      </View>

      <View className="gap-3 rounded-md border-[0.5px] border-[#ECECEC] bg-white p-3">
        {rows.length === 0 ? (
          <Text
            style={{ writingDirection: 'rtl' }}
            className="font-cairo text-[13px] text-[#6B6A6A]"
          >
            {PREFS_TEXT.recordedEmpty}
          </Text>
        ) : (
          rows.map((r) => (
            <View key={r.label} className="flex-row items-start justify-between gap-3">
              <Text
                style={{ writingDirection: 'rtl' }}
                className="font-cairo-semibold text-[13px] text-[#6B6A6A]"
              >
                {r.label}
              </Text>
              <Text
                style={{ writingDirection: 'rtl' }}
                className="shrink font-cairo-medium text-[14px] text-[#111111]"
              >
                {r.value}
              </Text>
            </View>
          ))
        )}
      </View>

      {data.shared && (
        <View testID="client-preferences-shared" className="gap-2">
          <View className="flex-row items-center gap-2">
            <Text
              style={{ writingDirection: 'rtl' }}
              className="font-cairo-semibold text-[14px] text-[#111111]"
            >
              {PREFS_TEXT.sharedTitle}
            </Text>
            <SharedBadge label={PREFS_TEXT.sharedBadge} />
          </View>
          {data.shared.alerts.length === 0 ? (
            <Text
              style={{ writingDirection: 'rtl' }}
              className="font-cairo text-[13px] text-[#6B6A6A]"
            >
              {PREFS_TEXT.sharedNone}
            </Text>
          ) : (
            data.shared.alerts.map((a) => <SharedAlertCard key={a.id} alert={a} />)
          )}
        </View>
      )}
    </View>
  );
}
