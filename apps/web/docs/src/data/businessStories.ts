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
  ],
};
