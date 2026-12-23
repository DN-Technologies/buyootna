import { Image } from 'expo-image';
import { Text, TouchableOpacity } from 'react-native';

import { t } from '@/shared/i18n';
import { TEXT_DIR } from '@/shared/utils/rtlText';

import BottomBar from '../components/BottomBar';
import { SheetButton } from '../components/ClientSheet';

/**
 * «اصدار فاتورة» and «ابدأ المحادثة» (app clients). Under RTL the first sits
 * on the right. An office has no invoices, so with an outside client the
 * bar has nothing and isn't shown.
 */
export default function ClientProfileBar({
  isOffice,
  canChat,
  opening,
  onIssueInvoice,
  onChat,
}: {
  isOffice: boolean;
  canChat: boolean;
  opening: boolean;
  onIssueInvoice: () => void;
  onChat: () => void;
}) {
  if (isOffice && !canChat) return null;
  return (
    <BottomBar>
      {!isOffice && (
        <SheetButton testID="client-issue-invoice" label={t('companyApp.issueInvoice')} onPress={onIssueInvoice} />
      )}
      {canChat && (
        <TouchableOpacity
          testID="client-start-chat"
          activeOpacity={0.85}
          onPress={onChat}
          disabled={opening}
          className="h-11 flex-1 flex-row items-center justify-center gap-2 rounded-3xl bg-[#D9E2EE]"
        >
          <Image source={require('@/assets/icons/clients/chat.svg')} style={{ width: 20, height: 20 }} />
          <Text style={TEXT_DIR} className="font-cairo-bold text-[14px] text-[#15304D]">
            {t('office.startChat')}
          </Text>
        </TouchableOpacity>
      )}
    </BottomBar>
  );
}
