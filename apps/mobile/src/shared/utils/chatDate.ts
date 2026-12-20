import { ChatMessage } from '@/shared/api/chat.service';
import { isEnglish, t } from '@/shared/i18n';
import { latinDigits } from '@/shared/utils/latinDigits';

export interface DateSeparatorItem {
  id: string;
  type: 'DATE';
  content: string;
}

export type DisplayMessage = ChatMessage | DateSeparatorItem;

/**
 * A message's time on this device, e.g. "2:05 م": 12-hour with ص/م, western
 * digits, the device's own time zone. Empty for an unparseable date.
 */
export function formatMessageTime(isoDate: string): string {
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '';
  // Built by hand: Intl hour-cycle/numbering support varies between engines
  const hours = date.getHours();
  const hour12 = hours % 12 === 0 ? 12 : hours % 12;
  const minutes = String(date.getMinutes()).padStart(2, '0');
  return `${hour12}:${minutes} ${hours < 12 ? t('ص', { context: 'time' }) : t('م', { context: 'time' })}`;
}

/** أمس / اليوم / full date label for the day a message was sent on. */
export function formatDayLabel(date: Date): string {
  const today = new Date();
  const yesterday = new Date(today);
  yesterday.setDate(today.getDate() - 1);
  if (date.toDateString() === today.toDateString()) return t('اليوم');
  if (date.toDateString() === yesterday.toDateString()) return t('أمس');
  return latinDigits(date.toLocaleDateString(isEnglish ? 'en-GB' : 'ar-KW-u-nu-latn', {
    day: 'numeric',
    month: 'long',
    year: 'numeric',
  }));
}

/**
 * Inserts a DATE separator item whenever the calendar day changes between
 * consecutive messages (pure client-side — the API returns a flat list).
 */
export function withDateSeparators(messages: ChatMessage[]): DisplayMessage[] {
  const result: DisplayMessage[] = [];
  let lastDayKey: string | null = null;
  for (const msg of messages) {
    const date = new Date(msg.createdAt);
    const dayKey = isNaN(date.getTime()) ? null : date.toDateString();
    if (dayKey && dayKey !== lastDayKey) {
      lastDayKey = dayKey;
      result.push({
        id: `date-${dayKey}`,
        type: 'DATE',
        content: formatDayLabel(date),
      });
    }
    result.push(msg);
  }
  return result;
}
