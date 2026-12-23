import type { LeadActivityKind, LeadStatus, ManualLeadStatus } from '@/shared/api/leads.service';
import { t } from '@/shared/i18n';

// Business Stories C4 «العملاء المحتملون» (kept in one place for a later
// English version)

export const LEAD_STATUS_LABEL: Record<LeadStatus, string> = {
  VIEWED: t('bstories.leads.leadStatusLabel.viewed'),
  INTERESTED: t('bstories.leads.leadStatusLabel.interested'),
  CONVERSATION: t('bstories.leads.leadStatusLabel.conversation'),
  VIEWING_REQUESTED: t('bstories.leads.leadStatusLabel.viewingRequested'),
  QUALIFIED: t('bstories.leads.leadStatusLabel.qualified'),
  CONVERTED: t('bstories.leads.leadStatusLabel.converted'),
  LOST: t('bstories.leads.leadStatusLabel.lost'),
};

// The stage chip's colours
export const LEAD_STATUS_TONE: Record<LeadStatus, { bg: string; fg: string }> = {
  VIEWED: { bg: '#F5F7F9', fg: '#6B6A6A' },
  INTERESTED: { bg: '#FAF2DB', fg: '#8A6A2F' },
  CONVERSATION: { bg: '#E8EEF6', fg: '#15304D' },
  VIEWING_REQUESTED: { bg: '#E8EEF6', fg: '#15304D' },
  QUALIFIED: { bg: '#E7F5EC', fg: '#1E7A43' },
  CONVERTED: { bg: '#1E7A43', fg: '#FFFFFF' },
  LOST: { bg: '#FDECEC', fg: '#D12121' },
};

// The tabs, in the order a lead moves
export const LEAD_TABS: (LeadStatus | 'ALL')[] = [
  'ALL',
  'INTERESTED',
  'CONVERSATION',
  'VIEWING_REQUESTED',
  'QUALIFIED',
  'CONVERTED',
  'LOST',
];

export const MANUAL_STATUSES: ManualLeadStatus[] = ['QUALIFIED', 'CONVERTED', 'LOST'];

export const MANUAL_STATUS_LABEL: Record<ManualLeadStatus, string> = {
  QUALIFIED: t('bstories.leads.manualStatusLabel.qualified'),
  CONVERTED: t('bstories.leads.manualStatusLabel.converted'),
  LOST: t('bstories.leads.manualStatusLabel.lost'),
};

export const ACTIVITY_LABEL: Record<LeadActivityKind, string> = {
  INTERESTED: t('bstories.leads.activityLabel.interested'),
  DETAILS_REQUESTED: t('bstories.leads.activityLabel.detailsRequested'),
  VIEWING_REQUESTED: t('bstories.leads.activityLabel.viewingRequested'),
  MANUAL: t('bstories.leads.activityLabel.manual'),
  OTHER: t('bstories.leads.activityLabel.other'),
};

export const LEADS_TEXT = {
  title: t('bstories.leads.title'),
  all: t('bstories.leads.all'),
  tab: (label: string, count: number | undefined) => (count ? `${label} ${count}` : label),
  emptyTitle: t('bstories.leads.emptyTitle'),
  emptyBody: t('bstories.leads.emptyBody'),
  emptyStage: t('bstories.leads.emptyStage'),
  error: t('bstories.leads.error'),
  retry: t('bstories.leads.retry'),
  aboutBusiness: t('bstories.leads.aboutBusiness'),
  listingGone: t('bstories.leads.listingGone'),
  fromStory: (date: string) => t('bstories.leads.fromStory', { date }),
  // The lead's page
  leadTitle: t('bstories.leads.leadTitle'),
  history: t('bstories.leads.history'),
  chat: t('bstories.leads.chat'),
  addToClients: t('bstories.leads.addToClients'),
  inClients: t('bstories.leads.inClients'),
  changeStatus: t('bstories.leads.changeStatus'),
  added: t('bstories.leads.added'),
  addFailed: t('bstories.leads.addFailed'),
  chatFailed: t('bstories.leads.chatFailed'),
  statusSaved: t('bstories.leads.statusSaved'),
  statusFailed: t('bstories.leads.statusFailed'),
  // The status sheet
  current: t('bstories.leads.current'),
  pick: t('bstories.leads.pick'),
  note: t('bstories.leads.note'),
  notePlaceholder: t('bstories.leads.notePlaceholder'),
  lostPlaceholder: t('bstories.leads.lostPlaceholder'),
  save: t('bstories.leads.save'),
};
