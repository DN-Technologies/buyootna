import { DocSection } from "./types";

export const businessStories: DocSection = {
  slug: "business-stories",
  title: { en: "Business Stories", ar: "قصص الأعمال" },
  summary: {
    en: "Stories for companies and offices grow into marketing and client tools: private audiences, property cards, interest, questions, viewings, leads, campaigns and a team. Each part reaches testers in Buyootna Beta first, behind the `business-stories` feature flag; these stories grow as each part ships. Plan: docs/business-stories/.",
    ar: "تتحول قصص الشركات والمكاتب إلى أدوات تسويق وإدارة عملاء: جمهور خاص، بطاقات عقار، اهتمام، أسئلة، معاينات، عملاء محتملون، حملات وفريق عمل. يصل كل جزء أولاً إلى المختبرين في تطبيق Buyootna Beta خلف مفتاح الميزة business-stories، وتتوسع هذه القصص مع كل جزء يُنشر.",
  },
  stories: [
    {
      id: "business-stories-flag",
      title: {
        en: "Business Stories stay hidden until the `business-stories` feature flag opens them",
        ar: "تبقى ميزات قصص الأعمال مخفية حتى يفتحها مفتاح الميزة business-stories",
      },
      priority: "P0",
      story: {
        en: "Verify that the flag exists and is OFF everywhere it was added. Migration 20261208120000_business_stories_flag adds it OFF; nothing in the app or API uses it yet, so stories behave exactly as before. Each later Business Stories feature adds its own story here and checks this flag: its new routes answer 404 and its screens stay hidden while the flag is off for the caller.",
        ar: "تحقق من وجود المفتاح وأنه مُطفأ. يضيفه الترحيل 20261208120000_business_stories_flag مُطفأً، ولا يستخدمه التطبيق أو الخادم بعد، فتبقى القصص كما هي تماماً. كل ميزة لاحقة من قصص الأعمال تضيف قصتها هنا وتعتمد على هذا المفتاح: مساراتها الجديدة تجيب 404 وشاشاتها مخفية ما دام المفتاح مُطفأً للمستخدم.",
      },
      acceptanceCriteria: {
        en: [
          "After the migration, admin → «مفاتيح الميزات» lists `business-stories`, state OFF, with its description.",
          "Running the migration twice changes nothing (ON CONFLICT DO NOTHING), and an existing row's state is kept.",
          "GET /config/flags answers business-stories: false for every caller while it is OFF.",
          "Posting, watching, replying to and highlighting stories work exactly as before.",
        ],
        ar: [
          "بعد الترحيل تظهر business-stories في لوحة الإدارة ← «مفاتيح الميزات» بحالة «مُطفأ» ومع وصفها.",
          "تشغيل الترحيل مرتين لا يغيّر شيئاً، وتبقى حالة الصف الموجود كما هي.",
          "يجيب GET /config/flags بـ business-stories: false لكل مستخدم ما دام المفتاح مُطفأً.",
          "نشر القصص ومشاهدتها والرد عليها وإضافتها إلى المميزة تعمل كما كانت تماماً.",
        ],
      },
      testScenarios: {
        en: [
          "Dev server: open admin.dev → «مفاتيح الميزات» and confirm `business-stories` is there and OFF.",
          "Call GET /config/flags signed in and signed out: confirm business-stories is false.",
          "Set it to TESTERS with your user ID: GET /config/flags shows true for you within 15 s and false for another account. Set it back as the release plan says (TESTERS on dev for Beta testers).",
          "Post a story and watch it from another account: same behaviour as before this release.",
        ],
        ar: [
          "خادم التطوير: افتح admin.dev ← «مفاتيح الميزات» وتأكد من وجود business-stories بحالة «مُطفأ».",
          "استدعِ GET /config/flags بحساب وبدون حساب: تأكد أن business-stories قيمتها false.",
          "اجعله «المختبرون فقط» بمعرفك: يظهر true لك خلال 15 ثانية و false لحساب آخر. ثم اتركه كما تقول خطة الإصدار (المختبرون على خادم التطوير لمختبري Beta).",
          "انشر قصة وشاهدها من حساب آخر: السلوك نفسه كما قبل هذا الإصدار.",
        ],
      },
      updatedIn: "feat/bstories-0-foundation",
    },
    {
      id: "business-stories-property-card",
      title: {
        en: "A story's linked listing shows as a card with its price, size and rooms (flag on)",
        ar: "يظهر الإعلان المرتبط بالقصة كبطاقة فيها السعر والمساحة والغرف (عند تفعيل المفتاح)",
      },
      priority: "P1",
      story: {
        en: "Business Stories B1. When a company or office links one of its active listings to a story, viewers for whom the `business-stories` flag is on see a card at the bottom of the story instead of the «عرض الإعلان» pill: the listing's first photo, «<category> <type> · <location>», the price in KWD with Western digits (or «السعر غير معلن»), and a line with only the facts the listing has (size in m², rooms, bathrooms). Tapping the card opens the listing. The figures are read live from the listing, so editing the listing's price changes the card. With the flag off nothing changes: the API answers exactly as before (no extra fields, no extra query) and the app shows the pill.",
        ar: "قصص الأعمال B1. عندما تربط شركة أو مكتب أحد إعلاناته النشطة بقصة، يرى المشاهدون المفعّل لهم مفتاح business-stories بطاقة أسفل القصة بدل زر «عرض الإعلان»: الصورة الأولى للإعلان، «النوع والغرض · المنطقة»، السعر بالدينار بأرقام إنجليزية (أو «السعر غير معلن»)، وسطراً فيه ما يتوفر فقط من المساحة بالمتر المربع والغرف والحمامات. الضغط على البطاقة يفتح الإعلان. الأرقام تُقرأ من الإعلان مباشرة، فتعديل سعر الإعلان يغيّر البطاقة. ومع إطفاء المفتاح لا يتغير شيء: يجيب الخادم كما كان تماماً (دون حقول أو استعلامات إضافية) ويُظهر التطبيق الزر كما هو.",
      },
      acceptanceCriteria: {
        en: [
          "Flag OFF for the caller: every story route (feed, /stories/me, /stories/authors/:id, archive, highlights, publish) returns the listing link with only id, type, category, location and coverUrl, exactly as before.",
          "Flag ON for the caller: the same routes add price, areaSize, beds and baths to each linked listing, from the listing's current values (null when the listing doesn't have one).",
          "While the flag is TESTERS, an account not in the list still gets the old answer.",
          "Flag ON in the app: the story shows the card instead of «عرض الإعلان»; tapping it opens the listing.",
          "The card shows only the facts the listing has, with Western digits, and «غرفة» / «حمام» for one, «غرف» / «حمامات» for more.",
          "If the app's flag is on but the server didn't send the card fields, the app shows the «عرض الإعلان» pill, never a card saying «السعر غير معلن» by mistake.",
          "A listing that is no longer active or no longer the author's shows no card and no pill (unchanged).",
        ],
        ar: [
          "المفتاح مُطفأ للمستخدم: كل مسارات القصص (الخلاصة، /stories/me، /stories/authors/:id، الأرشيف، المميزة، النشر) تعيد رابط الإعلان بالحقول id وtype وcategory وlocation وcoverUrl فقط، كما كانت تماماً.",
          "المفتاح مفعّل للمستخدم: تضيف المسارات نفسها price وareaSize وbeds وbaths لكل إعلان مرتبط من قيمه الحالية (null إن لم تتوفر).",
          "ما دام المفتاح «المختبرون فقط»، يحصل الحساب غير المدرج على الجواب القديم.",
          "المفتاح مفعّل في التطبيق: تظهر البطاقة بدل «عرض الإعلان»، والضغط عليها يفتح الإعلان.",
          "تعرض البطاقة ما يتوفر فقط بأرقام إنجليزية، و«غرفة» / «حمام» للواحد و«غرف» / «حمامات» للأكثر.",
          "إن كان المفتاح مفعّلاً في التطبيق ولم يرسل الخادم حقول البطاقة، يظهر زر «عرض الإعلان» ولا تظهر بطاقة تقول «السعر غير معلن» خطأً.",
          "الإعلان غير النشط أو الذي لم يعد للناشر لا تظهر له بطاقة ولا زر (دون تغيير).",
        ],
      },
      testScenarios: {
        en: [
          "Automated: features/stories/tests/story-listing-cards.service.spec.ts (API) and features/stories/__tests__/StoryFooter.spec.tsx (app).",
          "Dev server, flag OFF: GET /stories/authors/<office id> with any account: the listing has only the 5 old fields.",
          "Set the flag to TESTERS with your user ID: within 15 s the same call shows price, areaSize, beds, baths for you, and still the 5 old fields for another account.",
          "Buyootna Beta as a tester: open a story linked to a listing: the card shows the listing's photo, price and facts; tap it: the listing opens. Edit the listing's price and reopen the story: the card shows the new price.",
          "Production app (flag OFF): the same story shows the «عرض الإعلان» pill as before.",
        ],
        ar: [
          "آلياً: story-listing-cards.service.spec.ts في الخادم و StoryFooter.spec.tsx في التطبيق.",
          "خادم التطوير والمفتاح مُطفأ: GET /stories/authors/<معرف المكتب> بأي حساب: للإعلان الحقول الخمسة القديمة فقط.",
          "اجعل المفتاح «المختبرون فقط» بمعرفك: خلال 15 ثانية يُظهر الطلب نفسه price وareaSize وbeds وbaths لك، ويبقى بالحقول الخمسة لحساب آخر.",
          "في Buyootna Beta كمختبر: افتح قصة مرتبطة بإعلان: تظهر البطاقة بالصورة والسعر والتفاصيل؛ اضغطها: يفتح الإعلان. عدّل سعر الإعلان وافتح القصة: يظهر السعر الجديد.",
          "تطبيق الإنتاج (المفتاح مُطفأ): تُظهر القصة نفسها زر «عرض الإعلان» كما كان.",
        ],
      },
      updatedIn: "feat/bstories-b1-property-card",
    },
  ],
};
