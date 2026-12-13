import type { InboxTab } from '@/shared/api/storyQuestions.service';

/** The API's limits (apps/api business-stories/questions/questions.dto.ts). */
export const QUESTION_MAX = 300;
export const ANSWER_MAX = 500;

/** Business Stories C3 «الأسئلة» (Arabic only for now, kept for translation). */
export const QUESTIONS_TEXT = {
  // Composer
  composerOn: 'الأسئلة مفتوحة',
  composerToggle: 'الأسئلة',
  // Viewer
  ask: 'اسأل',
  publicAnswers: (n: number) => `أسئلة وأجوبة · ${n}`,
  inboxPill: (n: number) => (n > 0 ? `الأسئلة · ${n}` : 'الأسئلة'),
  askTitle: 'اسأل عن هذه القصة',
  askHint: 'يصل سؤالك إلى صاحب القصة. إن أجاب علناً يظهر الجواب دون اسمك.',
  askPlaceholder: 'اكتب سؤالك...',
  send: 'إرسال',
  sent: 'تم إرسال سؤالك',
  askFailed: 'تعذر إرسال سؤالك، حاول مرة أخرى',
  tooMany: 'أرسلت أسئلة كثيرة على هذه القصة، حاول بعد قليل',
  closed: 'الأسئلة مغلقة على هذه القصة',
  publicTitle: 'أسئلة وأجوبة',
  noPublic: 'لا توجد أجوبة بعد',
  loadFailed: 'تعذر التحميل',
  retry: 'إعادة المحاولة',
  // Inbox
  inboxTitle: 'الأسئلة',
  menu: 'الأسئلة',
  emptyPending: 'لا توجد أسئلة جديدة',
  emptyAnswered: 'لم تجب على أسئلة بعد',
  emptyHidden: 'لا توجد أسئلة مخفية',
  storyEnded: 'انتهت القصة',
  answeredPublic: 'أُجيب علناً',
  answeredPrivate: 'أُجيب في المحادثة',
  hidden: 'مخفي',
  // Answer sheet
  answerTitle: 'الإجابة على السؤال',
  answerPlaceholder: 'اكتب الجواب...',
  privately: 'رد في المحادثة',
  privatelyHint: 'يصل الجواب إلى السائل وحده في المحادثة',
  publicly: 'رد علني على القصة',
  publiclyHint: 'يظهر السؤال والجواب لمشاهدي القصة دون اسم السائل',
  publicEnded: 'انتهت القصة: الرد في المحادثة فقط',
  tooLate: 'انتهت مدة الإجابة (7 أيام بعد انتهاء القصة)',
  sendAnswer: 'إرسال الجواب',
  hide: 'إخفاء السؤال',
  answeredToast: 'تم إرسال الجواب',
  hiddenToast: 'تم إخفاء السؤال',
  answerFailed: 'تعذر إرسال الجواب',
};

export const INBOX_TABS: { key: InboxTab; label: string }[] = [
  { key: 'PENDING', label: 'جديدة' },
  { key: 'ANSWERED', label: 'تمت الإجابة' },
  { key: 'HIDDEN', label: 'مخفية' },
];
