import { matchedClients } from '../matching/strings';

/**
 * Business Stories A1: who sees a story. Arabic only for now; kept here so
 * a later app-wide translation can pick them up (docs/business-stories).
 */
export const AUDIENCE_TEXT = {
  title: 'الجمهور',
  everyone: 'الجميع',
  everyoneHint: 'كل من يتصفح القصص',
  allClients: 'كل العملاء',
  allClientsHint: 'عملاؤك في «قائمة العملاء» ممن لديهم التطبيق',
  selected: 'عملاء محددون',
  selectedHint: 'اختر شرائح أو قوائم أو عملاء',
  // A2
  segments: 'شرائح ذكية',
  segmentHint: (n: number) => (n === 1 ? 'عميل واحد الآن' : `${n} عملاء الآن`),
  fromSegment: (name: string) => `شريحة ${name}`,
  lists: 'القوائم',
  clients: 'العملاء',
  noLists: 'لا توجد قوائم بعد',
  noClients: 'لا يوجد عملاء لديهم التطبيق في قائمتك',
  done: (n: number) => (n > 0 ? `تم (${n})` : 'تم'),
  // Under the choices: who can't see it, and that it's a snapshot
  help: 'يرى القصة من في الجمهور عند النشر فقط. العملاء خارج التطبيق لا يرونها.',
  chip: (label: string) => `الجمهور: ${label}`,
  // A4
  exclude: 'استثناء',
  excludeHint: 'لن يرى القصة من تستثنيه، حتى لو كان في قائمة مختارة',
  excludedCount: (n: number) => `مستثنى ${n}`,
  // A5
  willSee: (n: number) =>
    n === 0 ? 'لن يرى القصة أحد' : n === 1 ? 'سيرى القصة عميل واحد' : `سيرى القصة ${n} عملاء`,
  showAudience: 'عرض الجمهور',
  previewTitle: 'الجمهور',
  fromAll: 'كل العملاء',
  fromClients: 'عملاء محددون',
  fromList: (name: string) => `قائمة ${name}`,
  people: 'من سيرى القصة',
  more: (n: number) => `و${n} آخرون`,
  excludedTitle: 'مستثنون',
  externalTitle: 'خارج التطبيق، لن يروا القصة',
  previewFailed: 'تعذر عرض الجمهور',
  emptyHint: 'لا يوجد في هذا الجمهور عملاء لديهم التطبيق',
  privateBadge: (count: number) => `خاصة · ${count}`,
  privateLocked: 'القصص الخاصة لا تضاف إلى المميزة',
  // D2
  matches: 'العملاء المطابقون للإعلان',
  fromMatch: 'عملاء مطابقون',
  nobodyChosen:
    'لم تختر من يرى القصة. افتح «الجمهور» واختر عملاء أو «الجميع».',
  chosen: (lists: number, clients: number, segments = 0, matches = 0) =>
    [
      segments === 1 ? 'شريحة واحدة' : segments > 1 ? `${segments} شرائح` : null,
      lists === 1 ? 'قائمة واحدة' : lists > 1 ? `${lists} قوائم` : null,
      matches > 0 ? matchedClients(matches) : null,
      clients === 1 ? 'عميل واحد' : clients > 1 ? `${clients} عملاء` : null,
    ]
      .filter(Boolean)
      .join(' و'),
};
