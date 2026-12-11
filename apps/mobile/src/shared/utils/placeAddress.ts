import { AREAS } from '@/shared/utils/data/locations';

const SEPARATOR = /\s*[،,]\s*/;

/** Alef forms, taa marbuta / haa and yaa / alef maqsura read alike. */
export function looseArabic(text: string): string {
  return text
    .replace(/[ً-ْـ]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ')
    .trim();
}

// «الفروانيه» as our list spells it: «الفروانية»
const AREA_SPELLING = new Map(
  Object.values(AREAS)
    .flat()
    .map((area) => [looseArabic(area.label), area.label]),
);

/**
 * An address as it's read in Kuwait, the area first. The map's own Arabic
 * text is back to front and starts with a comma:
 *   «، قطعة 3، شارع 123 3، الفروانيه، الكويت»
 *   → «الفروانية، قطعة 3، شارع 123، منزل 3»
 * Only that text is reordered; an address someone typed keeps its order.
 */
export function tidyAddress(text?: string | null): string {
  const value = text?.trim() ?? '';
  const parts = value.split(SEPARATOR).filter(Boolean);
  if (!/^[،,]/.test(value)) return value.replace(/[\s،,]+$/, '');

  const country = parts.length > 1 && parts[parts.length - 1] === 'الكويت';
  if (country) parts.pop();
  // The last part is the place; before it, the block and the street
  const place = parts.length > 1 ? parts.pop() : undefined;
  const details = parts.flatMap((part) => {
    // «شارع 123 3»: the house number is stuck to the street
    const house = part.match(/^(\S+\s+.*\S)\s+(\d+)$/);
    return house ? [house[1], `منزل ${house[2]}`] : [part];
  });
  return [place && (AREA_SPELLING.get(looseArabic(place)) ?? place), ...details]
    .filter(Boolean)
    .join('، ');
}
