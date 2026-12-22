import type { InboxTab } from '@/shared/api/storyQuestions.service';
import { t } from '@/shared/i18n';

/** The API's limits (apps/api business-stories/questions/questions.dto.ts). */
export const QUESTION_MAX = 300;
export const ANSWER_MAX = 500;

/** Business Stories C3 «الأسئلة» (Arabic only for now, kept for translation). */
export const QUESTIONS_TEXT = {
  // Composer
  composerOn: t('bstories.questions.composerOn'),
  composerToggle: t('bstories.questions.composerToggle'),
  // Viewer
  ask: t('bstories.questions.ask'),
  publicAnswers: (n: number) => t('bstories.questions.publicAnswers', { n }),
  inboxPill: (n: number) =>
    n > 0 ? t('bstories.questions.inboxPill', { n }) : t('bstories.questions.menu'),
  askTitle: t('bstories.questions.askTitle'),
  askHint: t('bstories.questions.askHint'),
  askPlaceholder: t('bstories.questions.askPlaceholder'),
  send: t('bstories.questions.send'),
  sent: t('bstories.questions.sent'),
  askFailed: t('bstories.questions.askFailed'),
  tooMany: t('bstories.questions.tooMany'),
  closed: t('bstories.questions.closed'),
  publicTitle: t('bstories.questions.publicTitle'),
  noPublic: t('bstories.questions.noPublic'),
  loadFailed: t('bstories.questions.loadFailed'),
  retry: t('bstories.questions.retry'),
  // Inbox
  inboxTitle: t('bstories.questions.inboxTitle'),
  menu: t('bstories.questions.menu'),
  emptyPending: t('bstories.questions.emptyPending'),
  emptyAnswered: t('bstories.questions.emptyAnswered'),
  emptyHidden: t('bstories.questions.emptyHidden'),
  storyEnded: t('bstories.questions.storyEnded'),
  answeredPublic: t('bstories.questions.answeredPublic'),
  answeredPrivate: t('bstories.questions.answeredPrivate'),
  hidden: t('bstories.questions.hidden'),
  // Answer sheet
  answerTitle: t('bstories.questions.answerTitle'),
  answerPlaceholder: t('bstories.questions.answerPlaceholder'),
  privately: t('bstories.questions.privately'),
  privatelyHint: t('bstories.questions.privatelyHint'),
  publicly: t('bstories.questions.publicly'),
  publiclyHint: t('bstories.questions.publiclyHint'),
  publicEnded: t('bstories.questions.publicEnded'),
  tooLate: t('bstories.questions.tooLate'),
  sendAnswer: t('bstories.questions.sendAnswer'),
  hide: t('bstories.questions.hide'),
  answeredToast: t('bstories.questions.answeredToast'),
  hiddenToast: t('bstories.questions.hiddenToast'),
  answerFailed: t('bstories.questions.answerFailed'),
};

export const INBOX_TABS: { key: InboxTab; label: string }[] = [
  { key: 'PENDING', label: t('bstories.questions.tab.pending') },
  { key: 'ANSWERED', label: t('bstories.questions.tab.answered') },
  { key: 'HIDDEN', label: t('bstories.questions.tab.hidden') },
];
