import type { Href } from 'expo-router';

import type { PulseItem, PulseKind, PulseTone } from '@/shared/api/pulse.service';
import { type PulseView, pulseView } from '@/shared/components/pulse/pulseItems';

export const BUSINESS_HUB_FLAG = 'business-hub';

export type BusinessType = 'COMPANY' | 'OFFICE';

// «يحتاج ردك» lists at most this many
export const MAX_NEEDS = 4;

// With «مركز العمل» on, the notch keeps these: good news and chances, which
// nobody is waiting on the business to answer. A company's new public
// requests stay here: they're open to every company of the specialty, never
// addressed to this one, and «طلبات عامة» lists them right below the bar
const NOTCH_KINDS: ReadonlySet<PulseKind> = new Set(['myStory', 'publicRequests']);

// …and «مركز العمل» has what needs an answer
const NEED_KINDS: ReadonlySet<PulseKind> = new Set([
  'privateRequests',
  'offerAccepted',
  'billing',
  'adExpiring',
  'adCredits',
]);

// Most urgent first: the tone, then, between equals, this order
const TONE_RANK: Record<PulseTone, number> = { red: 0, amber: 1, gold: 2 };
const KIND_RANK: PulseKind[] = [
  'privateRequests',
  'offerAccepted',
  'adExpiring',
  'adCredits',
  'billing',
];

/** What the pill's notch shows: everything, or with the hub only good news. */
export function notchItems(items: PulseItem[], businessHub: boolean): PulseItem[] {
  return businessHub ? items.filter((i) => NOTCH_KINDS.has(i.kind)) : items;
}

/** The office's ads it can still publish, from its home: packages and free. */
export interface AdBalance {
  status: 'loading' | 'error' | 'ready';
  value?: number;
  retry?: () => void;
}

/**
 * The pulse counts only an office's package credits, so with a free ad left
 * it says they ran out: the home's own balance (packages and free ads, as
 * «عقارات المكتب» counts it) decides. More than one left: nothing to do.
 */
function withBalance(item: PulseItem, balance?: AdBalance): PulseItem | null {
  if (item.kind !== 'adCredits' || balance?.value === undefined) return item;
  const left = balance.value;
  if (left > 1) return null;
  return { ...item, count: left, tone: left === 0 ? 'red' : 'amber' };
}

/** «يحتاج ردك»: what waits on the business, most urgent first. */
export function hubNeeds(items: PulseItem[], balance?: AdBalance): PulseItem[] {
  return items
    .filter((i) => NEED_KINDS.has(i.kind))
    .map((i) => withBalance(i, balance))
    .filter((i): i is PulseItem => i !== null)
    .sort(
      (a, b) =>
        TONE_RANK[a.tone] - TONE_RANK[b.tone] ||
        KIND_RANK.indexOf(a.kind) - KIND_RANK.indexOf(b.kind),
    )
    .slice(0, MAX_NEEDS);
}

/**
 * How many things need an answer: each request, accepted offer or expiring
 * ad counts; a bill or the ad balance is one thing (its count is days or
 * credits, not things).
 */
export function needsCount(needs: PulseItem[]): number {
  return needs.reduce(
    (sum, i) => sum + (i.kind === 'billing' || i.kind === 'adCredits' ? 1 : i.count),
    0,
  );
}

export const badgeText = (count: number) => (count > 9 ? '9+' : String(count));

function things(count: number) {
  if (count === 1) return 'أمر واحد يحتاج ردك';
  if (count === 2) return 'أمران يحتاجان ردك';
  if (count <= 10) return `${count} أمور تحتاج ردك`;
  return `${count} أمراً يحتاج ردك`;
}

/** The button's label for a screen reader: its name, then what's waiting. */
export function hubButtonLabel(count: number | null): string {
  if (count === null) return 'مركز العمل';
  return count === 0 ? 'مركز العمل، لا شيء بانتظارك' : `مركز العمل، ${things(count)}`;
}

const companyRequests = (scope: 'company' | 'public'): Href => ({
  pathname: '/(company)/company-requests',
  params: { scope },
});

/**
 * A row's words and screen. Several private requests open «الطلبات» on the
 * private list (the tab keeps the list last shown, which may be public).
 */
export function hubRowView(item: PulseItem, type: BusinessType): PulseView {
  const view = pulseView(item, type);
  if (item.kind === 'privateRequests' && !item.refId) {
    return { ...view, href: companyRequests('company') };
  }
  return view;
}
