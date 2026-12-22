import { t } from '@/shared/i18n';
import type { IdentityType } from '@/shared/store/useAuthStore';

export interface ChatStarterContext {
  // Who I am in this chat
  me?: IdentityType | null;
  // What the chat is about
  about: 'property' | 'request' | null;
}

/**
 * First messages to suggest in a chat with no messages yet. A tap puts
 * one in the message box to edit, never sends it. A business is the one
 * answering; a person is the one asking.
 */
export function chatStarters({ me, about }: ChatStarterContext): string[] {
  const business = me === 'COMPANY' || me === 'OFFICE';
  if (about === 'property') {
    return business
      ? [
          t('chat.starters.ownerThanks'),
          t('chat.starters.ownerAvailable'),
          t('chat.starters.ownerWhen'),
        ]
      : [
          t('chat.starters.stillAvailable'),
          t('chat.starters.negotiable'),
          t('chat.starters.whenView'),
          t('chat.starters.moreLocation'),
        ];
  }
  if (about === 'request') {
    return business
      ? [
          t('chat.starters.companySaw'),
          t('chat.starters.companyWhen'),
          t('chat.starters.companyDetails'),
        ]
      : [
          t('chat.starters.clientSeen'),
          t('chat.starters.clientStart'),
          t('chat.starters.clientCost'),
        ];
  }
  return business
    ? [t('chat.starters.howHelp'), t('chat.starters.thanks')]
    : [
        t('chat.starters.askProperty'),
        t('chat.starters.services'),
        t('chat.starters.visit'),
      ];
}
