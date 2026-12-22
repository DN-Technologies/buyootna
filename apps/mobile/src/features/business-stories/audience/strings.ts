import { t } from '@/shared/i18n';

import { matchedClients } from '../matching/strings';

/**
 * Business Stories A1: who sees a story. Arabic only for now; kept here so
 * a later app-wide translation can pick them up (docs/business-stories).
 */
export const AUDIENCE_TEXT = {
  title: t('bstories.audience.title'),
  everyone: t('bstories.audience.everyone'),
  everyoneHint: t('bstories.audience.everyoneHint'),
  allClients: t('bstories.audience.allClients'),
  allClientsHint: t('bstories.audience.allClientsHint'),
  selected: t('bstories.audience.selected'),
  selectedHint: t('bstories.audience.selectedHint'),
  // A2
  segments: t('bstories.audience.segments'),
  segmentHint: (n: number) => t('bstories.audience.segmentHint', { count: n }),
  fromSegment: (name: string) => t('bstories.audience.fromSegment', { name }),
  lists: t('bstories.audience.lists'),
  clients: t('bstories.audience.clients'),
  noLists: t('bstories.audience.noLists'),
  noClients: t('bstories.audience.noClients'),
  done: (n: number) => (n > 0 ? t('bstories.audience.doneCount', { n }) : t('common.done')),
  // Under the choices: who can't see it, and that it's a snapshot
  help: t('bstories.audience.help'),
  chip: (label: string) => t('bstories.audience.chip', { label }),
  // A4
  exclude: t('bstories.audience.exclude'),
  excludeHint: t('bstories.audience.excludeHint'),
  excludedCount: (n: number) => t('bstories.audience.excludedCount', { n }),
  // A5
  willSee: (n: number) => t('bstories.audience.willSee', { count: n }),
  showAudience: t('bstories.audience.showAudience'),
  previewTitle: t('bstories.audience.previewTitle'),
  fromAll: t('bstories.audience.fromAll'),
  fromClients: t('bstories.audience.fromClients'),
  fromList: (name: string) => t('bstories.audience.fromList', { name }),
  people: t('bstories.audience.people'),
  more: (n: number) => t('bstories.audience.more', { n }),
  excludedTitle: t('bstories.audience.excludedTitle'),
  externalTitle: t('bstories.audience.externalTitle'),
  previewFailed: t('bstories.audience.previewFailed'),
  emptyHint: t('bstories.audience.emptyHint'),
  privateBadge: (count: number) => t('bstories.audience.privateBadge', { n: count }),
  privateLocked: t('bstories.audience.privateLocked'),
  // D2
  matches: t('bstories.audience.matches'),
  fromMatch: t('bstories.audience.fromMatch'),
  nobodyChosen:
    t('bstories.audience.nobodyChosen'),
  chosen: (lists: number, clients: number, segments = 0, matches = 0) =>
    [
      segments > 0 ? t('bstories.audience.segmentsCount', { count: segments }) : null,
      lists > 0 ? t('bstories.audience.listsCount', { count: lists }) : null,
      matches > 0 ? matchedClients(matches) : null,
      clients > 0 ? t('bstories.audience.clientsCount', { count: clients }) : null,
    ]
      .filter(Boolean)
      .join(t('bstories.audience.and')),
};
