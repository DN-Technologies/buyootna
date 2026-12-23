/**
 * Business Stories F4: the built-in «قوالب», as data. Edit this list to
 * change, add or remove a template: the app shows exactly what the API
 * sends (no app update needed). The spec's list, to be confirmed by the
 * owner (feature-spec F4, item 17).
 *
 * - `title` is pre-filled in the composer and the business can edit it;
 *   {{type}}, {{location}} and {{area}} come from the linked listing.
 * - `tag` is the small label on top (also editable).
 * - `needsListing`: the composer asks to link one of the business's ads.
 * - `showPrice`: the linked ad's price, live, as a badge.
 * - `style`: the colours, one of TEMPLATE_STYLES.
 *
 * Keys are permanent (stories keep them); a removed template's stories
 * still show their text.
 */
export interface BuiltInTemplate {
  key: string;
  name: { ar: string; en: string };
  tag: { ar: string; en: string };
  title: { ar: string; en: string };
  style: TemplateStyle;
  needsListing: boolean;
  showPrice: boolean;
}

export const TEMPLATE_STYLES = ['navy', 'gold', 'red', 'green'] as const;
export type TemplateStyle = (typeof TEMPLATE_STYLES)[number];

export const BUILT_IN_TEMPLATES: BuiltInTemplate[] = [
  {
    key: 'apartment-sale',
    name: { ar: 'شقة للبيع', en: 'Apartment for sale' },
    tag: { ar: 'للبيع', en: 'For sale' },
    title: { ar: 'شقة في {{location}}', en: 'Apartment in {{location}}' },
    style: 'navy',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'villa-rent',
    name: { ar: 'فيلا للإيجار', en: 'Villa for rent' },
    tag: { ar: 'للإيجار', en: 'For rent' },
    title: { ar: 'فيلا في {{location}}', en: 'Villa in {{location}}' },
    style: 'green',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'investment-land',
    name: { ar: 'أرض استثمارية', en: 'Investment land' },
    tag: { ar: 'فرصة استثمارية', en: 'Investment' },
    title: {
      ar: 'أرض {{area}} في {{location}}',
      en: '{{area}} land in {{location}}',
    },
    style: 'gold',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'special-offer',
    name: { ar: 'عرض خاص', en: 'Special offer' },
    tag: { ar: 'عرض خاص', en: 'Special offer' },
    title: { ar: 'عرض لفترة محدودة', en: 'For a limited time' },
    style: 'red',
    needsListing: false,
    showPrice: false,
  },
  {
    key: 'new-listing',
    name: { ar: 'عقار جديد', en: 'New listing' },
    tag: { ar: 'جديد', en: 'New' },
    title: {
      ar: '{{type}} جديد في {{location}}',
      en: 'New {{type}} in {{location}}',
    },
    style: 'navy',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'price-drop',
    name: { ar: 'تخفيض السعر', en: 'Price drop' },
    tag: { ar: 'تخفيض', en: 'Price drop' },
    title: { ar: 'سعر جديد', en: 'New price' },
    style: 'red',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'sold-rented',
    name: { ar: 'تم البيع / التأجير', en: 'Sold / rented' },
    tag: { ar: 'تم', en: 'Done' },
    title: { ar: '{{type}} في {{location}}', en: '{{type}} in {{location}}' },
    style: 'green',
    needsListing: true,
    showPrice: false,
  },
];
