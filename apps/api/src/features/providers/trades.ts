/**
 * «مجال التخصص» for an individual provider: trades for everyday home jobs,
 * and the services within each. Ids are stored; labels are shown (the app
 * reads this list from GET /providers/trades). Draft list for the owner to
 * review: add services by adding to a trade, never rename an id.
 */
export interface ProviderTrade {
  id: string;
  label: string;
  services: { id: string; label: string }[];
}

export const PROVIDER_TRADES: readonly ProviderTrade[] = [
  {
    id: 'electrical',
    label: 'الأعمال الكهربائية',
    services: [
      { id: 'electrical.wiring', label: 'تمديدات كهربائية' },
      { id: 'electrical.lighting', label: 'تركيب وحدات إنارة' },
      { id: 'electrical.switches', label: 'تركيب مفاتيح وأفياش' },
      { id: 'electrical.repair', label: 'صيانة الأعطال الكهربائية' },
      { id: 'electrical.panel', label: 'تركيب لوحات التوزيع' },
      { id: 'electrical.inspection', label: 'فحص التوصيلات الكهربائية' },
    ],
  },
  {
    id: 'plumbing',
    label: 'السباكة والأعمال الصحية',
    services: [
      { id: 'plumbing.leaks', label: 'كشف وإصلاح التسربات' },
      { id: 'plumbing.fixtures', label: 'تركيب أدوات صحية' },
      { id: 'plumbing.heaters', label: 'تركيب وصيانة السخانات' },
      { id: 'plumbing.drains', label: 'تسليك المجاري' },
      { id: 'plumbing.pumps', label: 'تركيب وصيانة المضخات' },
      { id: 'plumbing.tanks', label: 'تنظيف وصيانة الخزانات' },
    ],
  },
  {
    id: 'ac',
    label: 'التكييف والتبريد',
    services: [
      { id: 'ac.install', label: 'تركيب مكيفات' },
      { id: 'ac.maintenance', label: 'صيانة دورية' },
      { id: 'ac.cleaning', label: 'تنظيف المكيفات' },
      { id: 'ac.gas', label: 'تعبئة غاز' },
      { id: 'ac.central', label: 'صيانة التكييف المركزي' },
    ],
  },
  {
    id: 'carpentry',
    label: 'النجارة',
    services: [
      { id: 'carpentry.doors', label: 'تركيب وصيانة الأبواب' },
      { id: 'carpentry.furniture', label: 'تركيب وفك الأثاث' },
      { id: 'carpentry.cabinets', label: 'تفصيل خزائن ومطابخ' },
      { id: 'carpentry.repair', label: 'إصلاحات خشبية' },
    ],
  },
  {
    id: 'painting',
    label: 'الأصباغ',
    services: [
      { id: 'painting.interior', label: 'صبغ داخلي' },
      { id: 'painting.exterior', label: 'صبغ خارجي' },
      { id: 'painting.decor', label: 'أصباغ ديكورية' },
      { id: 'painting.wallpaper', label: 'تركيب ورق جدران' },
    ],
  },
  {
    id: 'aluminium-glass',
    label: 'الألمنيوم والزجاج',
    services: [
      { id: 'aluminium-glass.windows', label: 'تركيب وصيانة النوافذ' },
      { id: 'aluminium-glass.doors', label: 'أبواب ألمنيوم' },
      { id: 'aluminium-glass.glass', label: 'تركيب وتبديل الزجاج' },
      { id: 'aluminium-glass.showers', label: 'كبائن الاستحمام' },
    ],
  },
  {
    id: 'tiles',
    label: 'البلاط والسيراميك',
    services: [
      { id: 'tiles.install', label: 'تركيب بلاط وسيراميك' },
      { id: 'tiles.repair', label: 'إصلاح البلاط' },
      { id: 'tiles.grout', label: 'ترويب وعزل الفواصل' },
    ],
  },
  {
    id: 'gypsum',
    label: 'الجبس والديكور',
    services: [
      { id: 'gypsum.ceilings', label: 'أسقف جبسية' },
      { id: 'gypsum.boards', label: 'جدران جبس بورد' },
      { id: 'gypsum.repair', label: 'إصلاح الجبس' },
    ],
  },
  {
    id: 'smithing',
    label: 'الحدادة واللحام',
    services: [
      { id: 'smithing.doors', label: 'أبواب وشبابيك حديد' },
      { id: 'smithing.welding', label: 'لحام وإصلاح' },
      { id: 'smithing.shades', label: 'مظلات' },
    ],
  },
  {
    id: 'appliances',
    label: 'صيانة الأجهزة المنزلية',
    services: [
      { id: 'appliances.washers', label: 'غسالات' },
      { id: 'appliances.fridges', label: 'ثلاجات' },
      { id: 'appliances.ovens', label: 'أفران وطباخات' },
    ],
  },
  {
    id: 'satellite-cctv',
    label: 'الستلايت والكاميرات',
    services: [
      { id: 'satellite-cctv.satellite', label: 'تركيب ستلايت' },
      { id: 'satellite-cctv.cameras', label: 'تركيب كاميرات مراقبة' },
      { id: 'satellite-cctv.intercom', label: 'تركيب إنتركم' },
    ],
  },
];

const TRADE_IDS = new Set(PROVIDER_TRADES.map((t) => t.id));

export function isTradeId(id: string): boolean {
  return TRADE_IDS.has(id);
}

/** The service ids that belong to one of these trades. */
export function serviceIdsOf(tradeIds: readonly string[]): Set<string> {
  const wanted = new Set(tradeIds);
  return new Set(
    PROVIDER_TRADES.filter((t) => wanted.has(t.id)).flatMap((t) =>
      t.services.map((s) => s.id),
    ),
  );
}
