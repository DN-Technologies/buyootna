import { t } from '@/shared/i18n';

// Business Stories D1 «التفضيلات»: every word the screens show
export const PREFS_TEXT = {
  // The client's page
  section: t('bstories.preferences.section'),
  recordedEmpty: t('bstories.preferences.recordedEmpty'),
  record: t('bstories.preferences.record'),
  edit: t('bstories.preferences.edit'),
  sharedBadge: t('bstories.preferences.sharedBadge'),
  sharedTitle: t('bstories.preferences.sharedTitle'),
  sharedNone: t('bstories.preferences.sharedNone'),

  // The form
  formTitle: t('bstories.preferences.formTitle'),
  intent: t('bstories.preferences.intent'),
  anyIntent: t('bstories.preferences.anyIntent'),
  categories: t('bstories.preferences.categories'),
  governorates: t('bstories.preferences.governorates'),
  budget: t('bstories.preferences.budget'),
  budgetMin: t('bstories.preferences.budgetMin'),
  budgetMax: t('bstories.preferences.budgetMax'),
  bedsMin: t('bstories.preferences.bedsMin'),
  notes: t('bstories.preferences.notes'),
  notesHint: t('bstories.preferences.notesHint'),
  save: t('bstories.preferences.save'),
  clear: t('bstories.preferences.clear'),
  clearConfirm: t('bstories.preferences.clearConfirm'),
  saved: t('bstories.preferences.saved'),
  budgetOrder: t('bstories.preferences.budgetOrder'),

  // Shares a business received
  receivedTitle: t('bstories.preferences.receivedTitle'),
  receivedRow: (n: number) => t('bstories.preferences.receivedRow', { count: n }),
  receivedEmpty: t('bstories.preferences.receivedEmpty'),
  searchesCount: (n: number) => t('bstories.preferences.searchesCount', { count: n }),
  inBook: t('bstories.preferences.inBook'),
  fromIntro: (name: string) =>
    t('bstories.preferences.fromIntro', { name }),
  addToBook: t('bstories.preferences.addToBook'),
  openClient: t('bstories.preferences.openClient'),
  ignore: t('bstories.preferences.ignore'),
  added: t('bstories.preferences.added'),
  gone: t('bstories.preferences.gone'),

  // The customer's side
  shareMenu: t('bstories.preferences.shareMenu'),
  shareTitle: t('bstories.preferences.shareTitle'),
  consent: (name: string) =>
    t('bstories.preferences.consent', { name }),
  consentNone:
    t('bstories.preferences.consentNone'),
  shareButton: t('bstories.preferences.shareButton'),
  loadFailed: t('bstories.preferences.loadFailed'),
  loadFailedClient: t('bstories.preferences.loadFailedClient'),
  retry: t('bstories.preferences.retry'),
  stopButton: t('bstories.preferences.stopButton'),
  sharedToast: t('bstories.preferences.sharedToast'),
  stoppedToast: t('bstories.preferences.stoppedToast'),
  settingsRow: t('bstories.preferences.settingsRow'),
  settingsEmpty: t('bstories.preferences.settingsEmpty'),
  settingsIntro:
    t('bstories.preferences.settingsIntro'),
  stopConfirm: (name: string) => t('bstories.preferences.stopConfirm', { name }),
} as const;
