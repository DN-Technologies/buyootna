import type { SegmentField } from '@/shared/api/segments.service';
import { t } from '@/shared/i18n';

// Business Stories A2 «شرائح ذكية»: every word the screens show
export const SEGMENTS_TEXT = {
  title: t('bstories.segments.title'),
  entry: t('bstories.segments.entry'),
  intro:
    t('bstories.segments.intro'),
  empty: t('bstories.segments.empty'),
  create: t('bstories.segments.create'),
  newTitle: t('bstories.segments.newTitle'),
  editTitle: t('bstories.segments.editTitle'),
  name: t('bstories.segments.name'),
  namePlaceholder: t('bstories.segments.namePlaceholder'),
  match: t('bstories.segments.match'),
  all: t('bstories.segments.all'),
  any: t('bstories.segments.any'),
  conditions: t('bstories.segments.conditions'),
  addCondition: t('bstories.segments.addCondition'),
  noConditions: t('bstories.segments.noConditions'),
  count: (n: number) => t('bstories.segments.count', { count: n }),
  outsideApp: (n: number) => t('bstories.segments.outsideApp', { count: n }),
  zeroWarning: t('bstories.segments.zeroWarning'),
  preferencesNote: t('bstories.segments.preferencesNote'),
  save: t('bstories.segments.save'),
  remove: t('bstories.segments.remove'),
  removeConfirm: t('bstories.segments.removeConfirm'),
  nameRequired: t('bstories.segments.nameRequired'),
  pickField: t('bstories.segments.pickField'),
  apply: t('bstories.segments.apply'),
  from: t('bstories.segments.from'),
  to: t('bstories.segments.to'),
  deletedList: t('bstories.segments.deletedList'),
  loadFailed: t('bstories.segments.loadFailed'),
  members: (n: number) => t('bstories.audience.clientsCount', { count: n }),
};

/** The condition picker, wanted property first, then the book. */
export const FIELD_LABEL: Record<SegmentField, string> = {
  intent: t('bstories.segments.fieldLabel.intent'),
  category: t('bstories.segments.fieldLabel.category'),
  governorate: t('bstories.segments.fieldLabel.governorate'),
  budget: t('bstories.segments.fieldLabel.budget'),
  rooms: t('bstories.segments.fieldLabel.rooms'),
  status: t('bstories.segments.fieldLabel.status'),
  list: t('bstories.segments.fieldLabel.list'),
  engaged: t('bstories.segments.fieldLabel.engaged'),
  leadStatus: t('bstories.segments.fieldLabel.leadStatus'),
};
export const FIELD_ORDER: SegmentField[] = [
  'intent',
  'category',
  'governorate',
  'budget',
  'rooms',
  'status',
  'list',
  'engaged',
  'leadStatus',
];

export const INTENT_LABEL = { SALE: t('bstories.segments.intentLabel.sale'), RENT: t('bstories.segments.intentLabel.rent'), EXCHANGE: t('bstories.segments.intentLabel.exchange') } as const;
export const ENGAGED_LABEL = { 7: t('bstories.segments.engagedLabel.days7'), 30: t('bstories.segments.engagedLabel.days30'), 90: t('bstories.segments.engagedLabel.days90') } as const;
