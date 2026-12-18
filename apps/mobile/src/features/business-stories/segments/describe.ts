import { LEAD_STATUS_LABEL } from '@/features/business-stories/leads/strings';
import { STATUS_BADGE } from '@/features/company-clients/constants';
import type { LeadStatus } from '@/shared/api/leads.service';
import type { SegmentCondition } from '@/shared/api/segments.service';
import { GOVERNORATES } from '@/shared/utils/data/locations';
import { findCategoryByApiValue } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

import { ENGAGED_LABEL, INTENT_LABEL, SEGMENTS_TEXT } from './strings';

const join = (labels: string[]) => labels.join('، ');

function between(min: number | null, max: number | null, unit = '') {
  const u = unit ? ` ${unit}` : '';
  if (min !== null && max !== null) return `${formatNumber(min)} – ${formatNumber(max)}${u}`;
  if (max !== null) return `حتى ${formatNumber(max)}${u}`;
  return `${formatNumber(min ?? 0)}${u} أو أكثر`;
}

/**
 * One condition in plain Arabic for its chip («يريد الشراء», «في: حولي»…).
 * `listName` names the business's lists; one gone reads «قائمة محذوفة».
 */
export function describeCondition(
  c: SegmentCondition,
  listName: (id: string) => string | undefined,
): string {
  switch (c.field) {
    case 'intent':
      return `يريد ${INTENT_LABEL[c.value]}`;
    case 'category':
      return `نوع العقار: ${join(c.values.map((v) => findCategoryByApiValue(v)?.label ?? v))}`;
    case 'governorate':
      return `في: ${join(c.values.map((v) => GOVERNORATES.find((g) => g.id === v)?.label ?? v))}`;
    case 'budget':
      return `الميزانية ${between(c.min, c.max, 'د.ك')}`;
    case 'rooms':
      return `الغرف ${between(c.min, c.max)}`;
    case 'status':
      return `الحالة: ${join(c.values.map((v) => STATUS_BADGE[v].label))}`;
    case 'list':
      return `في قائمة: ${join(c.listIds.map((id) => listName(id) ?? SEGMENTS_TEXT.deletedList))}`;
    case 'engaged':
      return `تفاعل مع قصصك ${ENGAGED_LABEL[c.days]}`;
    case 'leadStatus':
      return `مرحلة الاهتمام: ${join(c.values.map((v) => LEAD_STATUS_LABEL[v as LeadStatus] ?? v))}`;
  }
}
