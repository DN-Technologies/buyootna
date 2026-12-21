import { useRouter } from 'expo-router';
import { Text, TouchableOpacity } from 'react-native';

import { FORWARD_MARK, TEXT_DIR } from '@/shared/utils/rtlText';

import { PREFS_TEXT } from './strings';
import { useReceivedShares } from './usePreferences';

/** «قائمة العملاء»: «n عملاء شاركوا تفضيلاتهم معك ‹», only when there are. */
export default function ReceivedSharesBanner() {
  const router = useRouter();
  const { data } = useReceivedShares();
  if (!data?.length) return null;
  return (
    <TouchableOpacity
      testID="clients-received-shares"
      activeOpacity={0.8}
      onPress={() => router.push('/shared-preferences' as never)}
      className="mx-4 flex-row items-center justify-between rounded-md border-[0.5px] border-[#C5A36D] bg-[#FBF6EC] px-3 py-3"
    >
      <Text style={TEXT_DIR} className="font-cairo-semibold text-[14px] text-[#15304D]">
        {PREFS_TEXT.receivedRow(data.length)}
      </Text>
      <Text className="font-cairo-semibold text-[14px] text-[#15304D]">{FORWARD_MARK}</Text>
    </TouchableOpacity>
  );
}
