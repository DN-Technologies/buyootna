import { LEAD_STATUS_LABEL } from '@/features/business-stories/leads/strings';
import { STATUS_BADGE } from '@/features/company-clients/constants';
import type { LeadStatus } from '@/shared/api/leads.service';
import type { SegmentCondition } from '@/shared/api/segments.service';
import { t } from '@/shared/i18n';
import { GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { categoryName, findCategoryByApiValue } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

import { ENGAGED_LABEL, INTENT_LABEL, SEGMENTS_TEXT } from './strings';

const join = (labels: string[]) => labels.join(t('bstories.listSeparator'));

function between(min: number | null, max: number | null, unit = '') {
  const u = unit ? ` ${unit}` : '';
  if (min !== null && max !== null) return `${formatNumber(min)} – ${formatNumber(max)}${u}`;
  if (max !== null) return t('bstories.segments.upTo', { value: `${formatNumber(max)}${u}` });
  return t('bstories.segments.orMore', { value: `${formatNumber(min ?? 0)}${u}` });
}

/**
 * One condition in plain words for its chip («يريد الشراء», «في: حولي»…).
 * `listName` names the business's lists; one gone reads «قائمة محذوفة».
 */
export function describeCondition(
  c: SegmentCondition,
  listName: (id: string) => string | undefined,
): string {
  switch (c.field) {
    case 'intent':
      return t('bstories.segments.describe.intent', { value: INTENT_LABEL[c.value] });
    case 'category':
      return t('bstories.segments.describe.category', {
        value: join(
          c.values.map((v) => {
            const found = findCategoryByApiValue(v);
            return found ? categoryName(found.label) : v;
          }),
        ),
      });
    case 'governorate':
      return t('bstories.segments.describe.governorate', {
        value: join(
          c.values.map((v) => {
            const g = GOVERNORATES.find((x) => x.id === v);
            return g ? placeName(g) : v;
          }),
        ),
      });
    case 'budget':
      return t('bstories.segments.describe.budget', {
        value: between(c.min, c.max, t('bstories.segments.kwd')),
      });
    case 'rooms':
      return t('bstories.segments.describe.rooms', { value: between(c.min, c.max) });
    case 'status':
      return t('bstories.segments.describe.status', {
        value: join(c.values.map((v) => STATUS_BADGE[v].label)),
      });
    case 'list':
      return t('bstories.segments.describe.list', {
        value: join(c.listIds.map((id) => listName(id) ?? SEGMENTS_TEXT.deletedList)),
      });
    case 'engaged':
      return t('bstories.segments.describe.engaged', { value: ENGAGED_LABEL[c.days] });
    case 'leadStatus':
      return t('bstories.segments.describe.leadStatus', {
        value: join(c.values.map((v) => LEAD_STATUS_LABEL[v as LeadStatus] ?? v)),
      });
  }
}
