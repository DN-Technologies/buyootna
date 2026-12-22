import type { ClientPreference } from '@/shared/api/preferences.service';
import { t } from '@/shared/i18n';
import { GOVERNORATES, placeName } from '@/shared/utils/data/locations';
import { categoryName, findCategoryByApiValue } from '@/shared/utils/data/propertyCategories';
import { formatNumber } from '@/shared/utils/formatNumber';

export const INTENT_LABELS = { SALE: t('bstories.preferences.intentLabels.sale'), RENT: t('bstories.preferences.intentLabels.rent'), EXCHANGE: t('bstories.preferences.intentLabels.exchange') } as const;

const governorateLabel = (id: string) => {
  const g = GOVERNORATES.find((x) => x.id === id);
  return g ? placeName(g) : id;
};

function budgetLine(min: number | null, max: number | null): string | null {
  if (min && max) return t('common.amountKwd', { amount: `${formatNumber(min)} - ${formatNumber(max)}` });
  if (max) return t('bstories.preferences.budgetUpTo', { amount: formatNumber(max) });
  if (min) return t('bstories.preferences.budgetFrom', { amount: formatNumber(min) });
  return null;
}

/** «ما يريده العميل» as label/value rows; empty when nothing was noted. */
export function preferenceRows(p: ClientPreference): { label: string; value: string }[] {
  const rows: { label: string; value: string }[] = [];
  if (p.intent) rows.push({ label: t('bstories.preferences.intent'), value: INTENT_LABELS[p.intent] });
  if (p.categories.length)
    rows.push({
      label: t('bstories.preferences.categories'),
      value: p.categories
        .map((c) => {
          const found = findCategoryByApiValue(c);
          return found ? categoryName(found.label) : c;
        })
        .join(t('bstories.listSeparator')),
    });
  if (p.governorateIds.length)
    rows.push({
      label: t('bstories.preferences.governorates'),
      value: p.governorateIds.map(governorateLabel).join(t('bstories.listSeparator')),
    });
  const budget = budgetLine(p.budgetMin, p.budgetMax);
  if (budget) rows.push({ label: t('bstories.preferences.summaryBudget'), value: budget });
  if (p.bedsMin) rows.push({ label: t('bstories.preferences.summaryRooms'), value: `${p.bedsMin}+` });
  if (p.notes) rows.push({ label: t('bstories.preferences.notes'), value: p.notes });
  return rows;
}
