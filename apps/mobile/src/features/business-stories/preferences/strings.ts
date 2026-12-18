// Business Stories D1 «التفضيلات»: every word the screens show
export const PREFS_TEXT = {
  // The client's page
  section: 'التفضيلات',
  recordedEmpty: 'لم تسجل تفضيلات لهذا العميل بعد',
  record: 'إضافة تفضيلات',
  edit: 'تعديل',
  sharedBadge: 'شاركها العميل',
  sharedTitle: 'عمليات البحث المحفوظة',
  sharedNone: 'لا توجد عمليات بحث مفعلة حالياً',

  // The form
  formTitle: 'تفضيلات العميل',
  intent: 'نوع العرض',
  anyIntent: 'الكل',
  categories: 'نوع العقار',
  governorates: 'المحافظات',
  budget: 'الميزانية (د.ك)',
  budgetMin: 'من',
  budgetMax: 'إلى',
  bedsMin: 'أقل عدد غرف',
  notes: 'ملاحظات',
  notesHint: 'مثال: يفضل دور أرضي، قريب من المدارس',
  save: 'حفظ التفضيلات',
  clear: 'مسح التفضيلات',
  clearConfirm: 'سيتم مسح التفضيلات التي سجلتها لهذا العميل.',
  saved: 'تم حفظ التفضيلات',
  budgetOrder: 'الحد الأدنى للميزانية أكبر من الحد الأعلى',

  // Shares a business received
  receivedTitle: 'شاركوا تفضيلاتهم',
  receivedRow: (n: number) =>
    n === 1 ? 'عميل شارك تفضيلاته معك' : `${n} عملاء شاركوا تفضيلاتهم معك`,
  receivedEmpty: 'لا يوجد عملاء يشاركون تفضيلاتهم معك حالياً',
  searchesCount: (n: number) => (n === 1 ? 'عملية بحث واحدة' : `${n} عمليات بحث`),
  inBook: 'في قائمة العملاء',
  fromIntro: (name: string) =>
    `${name} شارك معك عمليات البحث المحفوظة لديه. يمكنك إضافته إلى قائمة العملاء أو تجاهله.`,
  addToBook: 'إضافة إلى قائمة العملاء',
  openClient: 'فتح صفحة العميل',
  ignore: 'تجاهل',
  added: 'تمت إضافة العميل إلى قائمة العملاء',
  gone: 'لم يعد العميل يشارك تفضيلاته معك',

  // The customer's side
  shareMenu: 'شارك تفضيلاتي',
  shareTitle: 'مشاركة تفضيلاتي',
  consent: (name: string) =>
    `ستظهر لـ${name} عمليات البحث المحفوظة أدناه، وما تحفظه لاحقاً، لتقترح عليك عقارات تناسبك. لا نشارك أي شيء آخر، ويمكنك إيقاف المشاركة في أي وقت من الإعدادات.`,
  consentNone:
    'لا توجد لديك تنبيهات عقارات مفعلة. أنشئ تنبيهاً من «تنبيهاتي» أولاً لتتمكن من مشاركته.',
  shareButton: 'مشاركة',
  loadFailed: 'تعذر تحميل تفضيلاتك، حاول مرة أخرى',
  loadFailedClient: 'تعذر تحميل تفضيلات العميل، حاول مرة أخرى',
  retry: 'إعادة المحاولة',
  stopButton: 'إيقاف المشاركة',
  sharedToast: 'تمت مشاركة تفضيلاتك',
  stoppedToast: 'تم إيقاف المشاركة',
  settingsRow: 'مشاركة التفضيلات',
  settingsEmpty: 'لا تشارك تفضيلاتك مع أي جهة حالياً',
  settingsIntro:
    'الشركات والمكاتب التي تستطيع رؤية عمليات البحث المحفوظة لديك. أوقف المشاركة متى شئت.',
  stopConfirm: (name: string) => `لن تظهر عمليات البحث المحفوظة لديك لـ${name} بعد الآن.`,
} as const;
