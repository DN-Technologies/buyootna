import type { ClientPreference } from '@/shared/api/preferences.service';
import { GOVERNORATES } from '@/shared/utils/data/locations';
import { findCategoryByApiValue } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

export const INTENT_LABELS = { SALE: 'شراء', RENT: 'إيجار', EXCHANGE: 'بدل' } as const;

const governorateLabel = (id: string) => GOVERNORATES.find((g) => g.id === id)?.label ?? id;

function budgetLine(min: number | null, max: number | null): string | null {
  if (min && max) return `${formatNumber(min)} - ${formatNumber(max)} د.ك`;
  if (max) return `حتى ${formatNumber(max)} د.ك`;
  if (min) return `من ${formatNumber(min)} د.ك`;
  return null;
}

/** «ما يريده العميل» as label/value rows; empty when nothing was noted. */
export function preferenceRows(p: ClientPreference): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (p.intent) rows.push({ label: 'نوع العرض', value: INTENT_LABELS[p.intent] });
  if (p.categories.length)
    rows.push({
      label: 'نوع العقار',
      value: p.categories.map((c) => findCategoryByApiValue(c)?.label ?? c).join('، '),
    });
  if (p.governorateIds.length)
    rows.push({ label: 'المحافظات', value: p.governorateIds.map(governorateLabel).join('، ') });
  const budget = budgetLine(p.budgetMin, p.budgetMax);
  if (budget) rows.push({ label: 'الميزانية', value: budget });
  if (p.bedsMin) rows.push({ label: 'الغرف', value: `${p.bedsMin}+` });
  if (p.notes) rows.push({ label: 'ملاحظات', value: p.notes });
  return rows;
}
