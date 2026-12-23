import {
  ApprovalStatus,
  IdentityType,
  ListingStatus,
  ListingType,
  PrismaClient,
  PropertyCategory,
  Role,
} from '@prisma/client';
import * as bcrypt from 'bcrypt';

/**
 * Demo data for Buyootna Beta on the development server: 5 companies,
 * 5 offices (both approved and verified) and 20 live ads from the offices.
 * Every row it adds has an id starting with BETA, so `clear` finds them all
 * and a re-run replaces them. Development databases only: it refuses unless
 * APP_ENV=development (production has real users).
 */

const BETA = 'be7a0000-';
const uuid = (kind: number, n: number) =>
  `${BETA}${String(kind).padStart(4, '0')}-4000-8000-${String(n).padStart(12, '0')}`;
const KIND = {
  user: 1,
  individual: 2,
  individualData: 3,
  persona: 4,
  personaData: 5,
  property: 6,
  profile: 7,
} as const;

export const BETA_DEMO_EMAIL_DOMAIN = 'beta.buyootna.dev';

const COMPANIES = [
  { name: 'شركة الديرة للمقاولات', services: 'مقاول عام • مقاول بناء' },
  { name: 'المدار للاستشارات الهندسية', services: 'مكتب هندسي • دار استشارية' },
  { name: 'الأمان للتأمين العقاري', services: 'التأمين العقاري' },
  { name: 'لمسة للتصميم الداخلي', services: 'تصميم داخلي • ديكور' },
  { name: 'النخبة لإدارة الأملاك', services: 'إدارة أملاك • صيانة' },
];

const OFFICES = [
  'مكتب السالمية العقاري',
  'مكتب الخيران للعقارات',
  'مكتب العاصمة العقاري',
  'مكتب الجهراء للعقار',
  'مكتب الفروانية العقاري',
];

const IMAGES = [
  'https://images.unsplash.com/photo-1560448204-e02f11c3d0e2?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1502672260266-1c1ef2d93688?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1512917774080-9991f1c4c750?auto=format&fit=crop&w=800&q=80',
  'https://images.unsplash.com/photo-1580587771525-78b9dba3b914?auto=format&fit=crop&w=800&q=80',
];
const LOGO =
  'https://images.unsplash.com/photo-1560179707-f14e90ef3623?auto=format&fit=crop&w=300&q=80';

// The 20 ads: 4 per office, a mix of types and categories
const ADS: {
  type: ListingType;
  category: PropertyCategory;
  price: number | null;
  beds: number;
  baths: number;
  areaSize: number;
  description: string;
}[] = [
  {
    type: ListingType.SALE,
    category: PropertyCategory.VILLA,
    price: 420000,
    beds: 5,
    baths: 6,
    areaSize: 400,
    description:
      'فيلا حديثة بتشطيب سوبر ديلوكس، حديقة ومسبح، قريبة من الخدمات.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.APARTMENT,
    price: 450,
    beds: 2,
    baths: 2,
    areaSize: 110,
    description: 'شقة واسعة بإطلالة بحرية، مواقف مظللة وحارس.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.LAND,
    price: 260000,
    beds: 0,
    baths: 0,
    areaSize: 750,
    description: 'أرض سكنية على شارعين في موقع مميز.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.COMMERCIAL,
    price: 1200,
    beds: 0,
    baths: 1,
    areaSize: 90,
    description: 'محل تجاري على شارع رئيسي، واجهة زجاجية.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.HOUSE,
    price: 310000,
    beds: 4,
    baths: 4,
    areaSize: 375,
    description: 'بيت حكومي مجدد بالكامل، ثلاثة أدوار وسطح.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.VILLA,
    price: 1800,
    beds: 6,
    baths: 5,
    areaSize: 500,
    description: 'فيلا للإيجار مع ملحق ومواقف لثلاث سيارات.',
  },
  {
    type: ListingType.EXCHANGE,
    category: PropertyCategory.HOUSE,
    price: null,
    beds: 4,
    baths: 3,
    areaSize: 400,
    description: 'بيت للبدل مع بيت في منطقة قريبة من العاصمة.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.BUILDING,
    price: 950000,
    beds: 0,
    baths: 0,
    areaSize: 600,
    description: 'عمارة استثمارية مؤجرة بالكامل، دخل شهري ممتاز.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.APARTMENT,
    price: 380,
    beds: 2,
    baths: 1,
    areaSize: 85,
    description: 'شقة جديدة قريبة من الجمعية والمدارس.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.APARTMENT,
    price: 145000,
    beds: 3,
    baths: 3,
    areaSize: 160,
    description: 'شقة تمليك في برج حديث مع نادٍ صحي.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.INVESTMENT,
    price: 780000,
    beds: 0,
    baths: 0,
    areaSize: 1000,
    description: 'فرصة استثمارية: أرض تجارية مرخصة للبناء.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.HOUSE,
    price: 1100,
    beds: 5,
    baths: 4,
    areaSize: 400,
    description: 'بيت للإيجار للعائلات، قريب من المسجد.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.VILLA,
    price: 560000,
    beds: 6,
    baths: 7,
    areaSize: 500,
    description: 'فيلا زاوية بتصميم عصري ومصعد داخلي.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.COMMERCIAL,
    price: 2500,
    beds: 0,
    baths: 2,
    areaSize: 200,
    description: 'مكتب إداري مؤثث في برج تجاري.',
  },
  {
    type: ListingType.EXCHANGE,
    category: PropertyCategory.APARTMENT,
    price: null,
    beds: 3,
    baths: 2,
    areaSize: 140,
    description: 'شقة للبدل مع شقة أصغر في الفروانية.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.LAND,
    price: 190000,
    beds: 0,
    baths: 0,
    areaSize: 500,
    description: 'أرض في منطقة جديدة، قريبة من الطريق السريع.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.APARTMENT,
    price: 520,
    beds: 3,
    baths: 2,
    areaSize: 130,
    description: 'شقة أرضية مع حوش خاص.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.HOUSE,
    price: 275000,
    beds: 4,
    baths: 4,
    areaSize: 300,
    description: 'بيت قسائم بحالة ممتازة، جاهز للسكن.',
  },
  {
    type: ListingType.RENT,
    category: PropertyCategory.VILLA,
    price: 1500,
    beds: 5,
    baths: 5,
    areaSize: 450,
    description: 'فيلا شاليه على البحر للإيجار الشهري.',
  },
  {
    type: ListingType.SALE,
    category: PropertyCategory.BUILDING,
    price: 1200000,
    beds: 0,
    baths: 0,
    areaSize: 750,
    description: 'عمارة جديدة 24 شقة، تسليم فوري.',
  },
];

type Log = (line: string) => void;

export function assertDevelopment(env: NodeJS.ProcessEnv = process.env) {
  if (env.APP_ENV !== 'development') {
    throw new Error(
      `beta-demo runs only on the development server (APP_ENV=development, got ${env.APP_ENV ?? 'unset'})`,
    );
  }
}

/** Removes every row beta-demo added (ids starting with BETA). */
export async function clearBetaDemo(
  prisma: PrismaClient,
  log: Log = console.log,
) {
  const startsWith = { startsWith: BETA };
  const users = await prisma.user.findMany({
    where: { id: startsWith },
    select: { id: true },
  });
  const userIds = users.map((u) => u.id);
  // Their ads, then the accounts (identities and their data cascade)
  const { count: ads } = await prisma.property.deleteMany({
    where: { OR: [{ id: startsWith }, { userId: { in: userIds } }] },
  });
  await prisma.individualProfile.deleteMany({
    where: { userId: { in: userIds } },
  });
  const { count: accounts } = await prisma.user.deleteMany({
    where: { id: { in: userIds } },
  });
  log(`🧹 Removed ${accounts} demo accounts and ${ads} ads`);
}

export async function runBetaDemo(
  prisma: PrismaClient,
  { password, log = console.log }: { password: string; log?: Log },
) {
  await clearBetaDemo(prisma, log);

  const areas = await prisma.area.findMany({
    select: {
      id: true,
      name: true,
      governorate: { select: { id: true, name: true } },
    },
    orderBy: { name: 'asc' },
    take: 40,
  });
  if (areas.length === 0)
    throw new Error('No areas: seed the governorates first');
  const areaAt = (i: number) => areas[(i * 7) % areas.length];

  const hashed = await bcrypt.hash(password, 10);
  const maxRef = await prisma.property.aggregate({
    _max: { referenceNumber: true },
  });
  let reference = (maxRef._max.referenceNumber ?? 1000000) + 1;

  const accounts = [
    ...COMPANIES.map((c, i) => ({
      type: IdentityType.COMPANY,
      name: c.name,
      services: c.services,
      i,
    })),
    ...OFFICES.map((name, i) => ({
      type: IdentityType.OFFICE,
      name,
      services: null,
      i,
    })),
  ];

  const created: { email: string; type: IdentityType; name: string }[] = [];
  for (const [n, account] of accounts.entries()) {
    const kind = account.type === IdentityType.COMPANY ? 'company' : 'office';
    const email = `${kind}${account.i + 1}@${BETA_DEMO_EMAIL_DOMAIN}`;
    const userId = uuid(KIND.user, n + 1);
    const area = areaAt(n);
    const place = `${area.name}، ${area.governorate.name}`;
    const licenseNumber = `BETA-${kind.toUpperCase()}-${account.i + 1}`;

    await prisma.$transaction(async (tx) => {
      await tx.user.create({
        data: {
          id: userId,
          email,
          loginMethod: 'EMAIL',
          password: hashed,
          role: Role.INDIVIDUAL,
          name: account.name,
          termsAcceptedAt: new Date(),
        },
      });
      await tx.individualProfile.create({
        data: { id: uuid(KIND.profile, n + 1), userId },
      });
      // Their own individual persona, as every account has
      await tx.identity.create({
        data: {
          id: uuid(KIND.individual, n + 1),
          userId,
          type: IdentityType.INDIVIDUAL,
          isActive: false,
          individualData: {
            create: {
              id: uuid(KIND.individualData, n + 1),
              name: account.name,
            },
          },
        },
      });
      // The company or office, approved and verified, opened by default
      const data = {
        id: uuid(KIND.personaData, n + 1),
        name: account.name,
        about: `${account.name}: بيانات تجريبية لنسخة Beta.`,
        hqLocation: place,
        licenseNumber,
        licenseActivity:
          account.type === IdentityType.COMPANY
            ? 'خدمات عقارية'
            : 'وساطة عقارية',
        licenseExpiry: '31 ديسمبر 2027',
        logoUrl: LOGO,
        isVerified: true,
        status: ApprovalStatus.APPROVED,
      };
      await tx.identity.create({
        data: {
          id: uuid(KIND.persona, n + 1),
          userId,
          type: account.type,
          isActive: true,
          ...(account.type === IdentityType.COMPANY
            ? {
                companyData: {
                  create: {
                    ...data,
                    services: account.services,
                    serviceAreas: 'جميع المناطق',
                  },
                },
              }
            : { officeData: { create: data } }),
        },
      });
    });
    created.push({ email, type: account.type, name: account.name });
  }

  // 4 ads for each office
  const now = new Date();
  for (const [i, ad] of ADS.entries()) {
    const office = 5 + Math.floor(i / 4); // accounts 6..10 are the offices
    const area = areaAt(i + 3);
    await prisma.property.create({
      data: {
        id: uuid(KIND.property, i + 1),
        referenceNumber: reference++,
        userId: uuid(KIND.user, office + 1),
        identityId: uuid(KIND.persona, office + 1),
        type: ad.type,
        category: ad.category,
        price: ad.price,
        beds: ad.beds || null,
        baths: ad.baths || null,
        areaSize: ad.areaSize,
        description: ad.description,
        location: `${area.governorate.name} - ${area.name}`,
        governorateId: area.governorate.id,
        areaId: area.id,
        images: [IMAGES[i % IMAGES.length], IMAGES[(i + 1) % IMAGES.length]],
        status: ListingStatus.ACTIVE,
        isFeatured: i % 5 === 0,
        // Newest first: a few minutes apart
        publishedAt: new Date(now.getTime() - i * 5 * 60 * 1000),
        createdAt: new Date(now.getTime() - i * 5 * 60 * 1000),
      },
    });
  }

  log(`✅ ${created.length} demo accounts and ${ADS.length} ads`);
  for (const c of created)
    log(
      `   ${c.type === IdentityType.COMPANY ? 'شركة' : 'مكتب'}  ${c.email}  ${c.name}`,
    );
  return { accounts: created, ads: ADS.length };
}
