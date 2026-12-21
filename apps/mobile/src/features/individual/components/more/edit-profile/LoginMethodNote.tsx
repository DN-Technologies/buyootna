import { Feather } from '@expo/vector-icons';
import { Text, TouchableOpacity, View } from 'react-native';

import type { LoginMethod } from '@/shared/api/settings.service';
import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

const NOTE: Record<LoginMethod, string> = {
  PHONE:
    t('more.profile.loginNotePhone'),
  EMAIL:
    t('more.profile.loginNoteEmail'),
  BOTH: t('more.profile.loginNoteBoth'),
};

// Above the fields: what signs in, and so which of email / phone is required
export default function LoginMethodNote({
  method,
  onChange,
}: {
  method: LoginMethod | null;
  onChange: () => void;
}) {
  if (!method) return null;
  return (
    <View
      testID="login-method-note"
      className="flex-row gap-2 rounded-xl border border-[#DCE6F2] bg-[#F5F8FC] px-3 py-2.5"
    >
      <Feather name="info" size={16} color="#15304D" style={{ marginTop: 2 }} />
      <View className="flex-1">
        <Text
          className="font-cairo text-xs leading-[20px] text-[#111111]"
          style={TEXT_DIR}
        >
          {NOTE[method]}
        </Text>
        <TouchableOpacity
          testID="login-method-note-settings"
          onPress={onChange}
          className="mt-0.5 self-start"
        >
          <Text className="font-cairo-semibold text-xs text-[#15304D] underline">
            {t('more.profile.changeInSettings')}
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}
