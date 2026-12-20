import { Injectable, NotFoundException } from '@nestjs/common';
import { ListingStatus, Prisma } from '@prisma/client';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { IdentityStatsService } from '../../../core/trust-signals/identity-stats.service';
import {
  CompanySort,
  GetCompaniesFilterDto,
} from '../../company/dto/get-companies-filter.dto';
import { GetOfficesFilterDto } from '../../office/dto/get-offices-filter.dto';
import {
  OFFICE_LISTING_PROPERTY_SELECT,
  formatOfficeListings,
  formatServiceList,
  visibleServices,
} from './profile-formatting.util';
import { ProviderCardsService } from './provider-cards.service';
import { contactPhoneOf } from '../../identities/utils/contact-phone.util';
import { hasActiveCompanySubscription } from '../../company-subscriptions/company-subscription.rules';
import { splitList } from '../../properties/dto/get-properties-filter.dto';
import { readableLocation } from '../../../common/utils/location.util';
import { PROPERTY_CATEGORY_LABELS } from '../../properties/services/property-formatting.util';

const categoryLabel = (category?: string | null): string =>
  category
    ? ((PROPERTY_CATEGORY_LABELS as Record<string, string>)[category] ??
      category)
    : '';
import { notBlockedUserWhere } from '../../blocks/block.rules';

// مناطق تقديم الخدمة: «all of Kuwait» (the app's choice), matched by any place
const ALL_KUWAIT_AREAS = 'جميع مناطق الكويت';

@Injectable()
export class UsersDirectoryService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly providerCards: ProviderCardsService,
    private readonly identityStats: IdentityStatsService,
  ) {}

  // --- Find Companies ---
  // viewerUserId: signed in, accounts blocked either way aren't listed
  async findCompanies(filters: GetCompaniesFilterDto, viewerUserId?: string) {
    const {
      category,
      search,
      specialty,
      location,
      sort = 'NEWEST',
      page = 1,
      limit = 10,
    } = filters;
    const skip = (page - 1) * limit;

    const companyDataWhere: Prisma.CompanyIdentityDataWhereInput = {
      status: 'APPROVED',
    };

    if (category && category !== 'all') {
      const categories = category
        .split(',')
        .map((c) => c.trim())
        .filter(Boolean);

      if (categories.length === 1) {
        // A hidden service («اخفاء الخدمة») matches nothing
        companyDataWhere.servicesHidden = false;
        companyDataWhere.services = {
          contains: categories[0],
          mode: 'insensitive',
        };
      } else if (categories.length > 1) {
        companyDataWhere.servicesHidden = false;
        companyDataWhere.OR = categories.map((c) => ({
          services: { contains: c, mode: 'insensitive' as const },
        }));
      }
    }

    if (search) {
      companyDataWhere.name = {
        contains: search,
        mode: 'insensitive',
      };
    }

    // Each of these narrows further (AND); inside one, any value matches
    const narrowing: Prisma.CompanyIdentityDataWhereInput[] = [];
    const specialties = splitList(specialty);
    if (specialties) narrowing.push({ specialty: { in: specialties } });
    const places = splitList(location);
    if (places) {
      narrowing.push({
        OR: [
          ...places.flatMap((place) => [
            { hqLocation: { contains: place, mode: 'insensitive' as const } },
            {
              serviceAreas: { contains: place, mode: 'insensitive' as const },
            },
          ]),
          // A company serving all of Kuwait serves every governorate
          { serviceAreas: { contains: ALL_KUWAIT_AREAS } },
        ],
      });
    }
    if (narrowing.length > 0) companyDataWhere.AND = narrowing;

    const whereClause: Prisma.IdentityWhereInput = {
      type: 'COMPANY',
      companyData: companyDataWhere,
      // Suspended (تعطيل مؤقت) or blocked accounts aren't listed, nor one
      // the viewer blocked (or was blocked by)
      user: {
        isDisabled: false,
        isBlocked: false,
        ...(viewerUserId ? notBlockedUserWhere(viewerUserId) : {}),
      },
    };

    let formattedCompanies: Awaited<
      ReturnType<ProviderCardsService['formatCompanyCards']>
    >;
    let totalCount: number;

    if (sort === 'NEWEST') {
      // The default («الكل», owner): verified companies first, then the
      // highest rated (the cards' rating, from the reviews), then the
      // newest. Worked out over every match before paging
      const candidates = await this.prisma.identity.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        select: { id: true, companyData: { select: { isVerified: true } } },
      });
      const stats = await this.identityStats.getStats(
        candidates.map((c) => c.id),
      );
      const pageIds = orderOfficesForDirectory(
        candidates.map((c) => ({
          id: c.id,
          isVerified: !!c.companyData?.isVerified,
          rating: stats.get(c.id)?.rating ?? 0,
          reviewsCount: stats.get(c.id)?.reviewsCount ?? 0,
        })),
      )
        .slice(skip, skip + limit)
        .map((c) => c.id);
      const found = pageIds.length
        ? await this.prisma.identity.findMany({
            where: { id: { in: pageIds } },
            include: { companyData: true, user: true },
          })
        : [];
      const byId = new Map(found.map((i) => [i.id, i]));
      formattedCompanies = await this.providerCards.formatCompanyCards(
        pageIds.flatMap((id) => {
          const identity = byId.get(id);
          return identity ? [identity] : [];
        }),
      );
      totalCount = candidates.length;
    } else {
      // Rating and projects are aggregates computed per card (reviews,
      // properties), not columns, so the DB can't order by them: score
      // every matching approved company, sort, then page in memory.
      const identities = await this.prisma.identity.findMany({
        where: whereClause,
        orderBy: { createdAt: 'desc' },
        include: { companyData: true, user: true },
      });
      const all = await this.providerCards.formatCompanyCards(identities);
      formattedCompanies = sortCompanyCards(all, sort).slice(
        skip,
        skip + limit,
      );
      totalCount = all.length;
    }

    return {
      data: formattedCompanies,
      meta: {
        total: totalCount,
        current: page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page < Math.ceil(totalCount / limit),
      },
    };
  }

  // --- Find Offices ---
  async findOffices(filters: GetOfficesFilterDto, viewerUserId?: string) {
    const { search, location, page = 1, limit = 10 } = filters;
    const skip = (page - 1) * limit;

    const officeDataWhere: Prisma.OfficeIdentityDataWhereInput = {
      status: 'APPROVED',
    };

    if (search) {
      officeDataWhere.name = {
        contains: search,
        mode: 'insensitive',
      };
    }
    const places = splitList(location);
    if (places) {
      officeDataWhere.OR = places.map((place) => ({
        hqLocation: { contains: place, mode: 'insensitive' as const },
      }));
    }

    const whereClause: Prisma.IdentityWhereInput = {
      type: 'OFFICE',
      officeData: officeDataWhere,
      // Suspended (تعطيل مؤقت) or blocked accounts aren't listed, nor one
      // the viewer blocked (or was blocked by)
      user: {
        isDisabled: false,
        isBlocked: false,
        ...(viewerUserId ? notBlockedUserWhere(viewerUserId) : {}),
      },
    };

    // Owner: verified offices first, then the highest rated (the same
    // rating the cards show), then the newest. The rating comes from the
    // reviews, so the order is worked out before paging, over all offices
    // that match
    const candidates = await this.prisma.identity.findMany({
      where: whereClause,
      orderBy: { createdAt: 'desc' },
      select: { id: true, officeData: { select: { isVerified: true } } },
    });
    const stats = await this.identityStats.getStats(
      candidates.map((c) => c.id),
    );
    const pageIds = orderOfficesForDirectory(
      candidates.map((c) => ({
        id: c.id,
        isVerified: !!c.officeData?.isVerified,
        rating: stats.get(c.id)?.rating ?? 0,
        reviewsCount: stats.get(c.id)?.reviewsCount ?? 0,
      })),
    )
      .slice(skip, skip + limit)
      .map((c) => c.id);
    const totalCount = candidates.length;
    const found = pageIds.length
      ? await this.prisma.identity.findMany({
          where: { id: { in: pageIds } },
          include: { officeData: true, user: true },
        })
      : [];
    const byId = new Map(found.map((i) => [i.id, i]));
    const identities = pageIds.flatMap((id) => {
      const identity = byId.get(id);
      return identity ? [identity] : [];
    });

    const formattedOffices =
      await this.providerCards.formatOfficeCards(identities);

    return {
      data: formattedOffices,
      meta: {
        total: totalCount,
        current: page,
        limit,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page < Math.ceil(totalCount / limit),
      },
    };
  }

  // --- Find Company Details ---
  async findCompanyDetails(id: string) {
    const identity = await this.prisma.identity.findFirst({
      where: {
        OR: [{ id }, { userId: id, type: 'COMPANY' }],
        type: 'COMPANY',
      },
      include: {
        companyData: true,
        user: true,
        properties: {
          take: 10,
          select: {
            id: true,
            category: true,
            location: true,
            description: true,
            images: true,
            createdAt: true,
          },
        },
        // A hidden project (حالة ظهور المشروع) stays off the public profile
        projects: {
          where: { isHidden: false },
          orderBy: { createdAt: 'desc' as const },
        },
      },
    });

    if (!identity || !identity.companyData) {
      throw new NotFoundException('الشركة غير موجودة');
    }

    const companyData = identity.companyData;

    const [stats, responseTime, acceptsRequests] = await Promise.all([
      this.identityStats.getOne(identity.id),
      this.identityStats.getResponseTime(identity.id),
      // Private requests reach a company only while it is subscribed
      hasActiveCompanySubscription(this.prisma, identity.id),
    ]);

    // «الوصف» the company wrote for a service, in place of the made-up line
    const serviceRows = await this.prisma.companyService.findMany({
      where: { identityId: identity.id, isHidden: false },
      select: { type: true, title: true, description: true },
    });
    const described = new Map(
      serviceRows
        .filter((row) => row.description)
        .map((row) => [row.title || row.type, row.description!]),
    );
    const formattedServices = formatServiceList(
      visibleServices(companyData),
      companyData.name,
    ).map((service) => ({
      ...service,
      description: described.get(service.title) ?? service.description,
    }));

    // Real portfolio projects created via "اضافة مشروع لمعرض الأعمال" come
    // first; property-derived items (the legacy gallery source) follow.
    const formattedProjects = [
      ...(identity.projects || []).map((project) => ({
        id: project.id,
        title: project.title,
        description: project.description,
        category: '',
        imageUrl: project.images.length > 0 ? project.images[0] : undefined,
        // Every photo, for the full-screen viewer (imageUrl stays for older apps)
        images: project.images,
        completedDate: project.createdAt
          ? project.createdAt.toISOString().slice(0, 7)
          : '',
      })),
      ...(identity.properties || []).map((p) => ({
        id: p.id,
        // The category in Arabic («أرض», not «LAND»: QA)
        title: `${categoryLabel(p.category) || 'مشروع'} - ${p.location || 'الكويت'}`,
        category: categoryLabel(p.category),
        imageUrl: p.images && p.images.length > 0 ? p.images[0] : undefined,
        images: p.images ?? [],
        completedDate: p.createdAt ? p.createdAt.toISOString().slice(0, 7) : '',
      })),
    ];

    return {
      id: identity.id,
      userId: identity.userId,
      name: companyData.name,
      logoUrl: companyData.logoUrl,
      // Its cover (3:1) behind the logo; null keeps the navy band
      coverUrl: companyData.coverUrl ?? null,
      isVerified: companyData.isVerified,
      // The website shows a shared profile only when the directory lists it
      isListed: isListed(companyData.status, identity.user),
      // «التخصص»: طلب عرض سعر shows it as the request's field (مجال التخصص)
      specialty: companyData.specialty ?? null,
      acceptsRequests,
      isActiveNow: stats.presence.isOnline,
      lastSeenAt: stats.presence.lastSeenAt,
      rating: stats.rating,
      reviewsCount: stats.reviewsCount,
      responseTime,
      bio: companyData.about,
      // A pin saved as raw coordinates isn't shown
      location:
        readableLocation(companyData.hqLocation) || companyData.serviceAreas,
      // The address opens the map at this point (owner); null when the
      // address wasn't picked on the map
      latitude: companyData.latitude ?? null,
      longitude: companyData.longitude ?? null,
      servicesCount: formattedServices.length,
      projectsCount: formattedProjects.length,
      instagramUrl: null,
      twitterUrl: null,
      // The persona's contact number (its own, or the account's)
      phone: contactPhoneOf(identity, identity.user),
      // Companies and offices are reached by phone or in-app chat only
      whatsapp: null,
      // مواعيد العمل as the company set them (null: not set yet)
      workingHours: companyData.workingHours ?? null,
      services: formattedServices,
      projects: formattedProjects,
    };
  }

  // --- Find Office Details ---
  async findOfficeDetails(id: string) {
    const identity = await this.prisma.identity.findFirst({
      where: {
        OR: [{ id }, { userId: id, type: 'OFFICE' }],
        type: 'OFFICE',
      },
      include: {
        officeData: true,
        user: true,
        // Only the office's live ads (it was every status, drafts too),
        // newest first, enough for the tab's per-governorate cards
        properties: {
          where: { status: ListingStatus.ACTIVE, isHidden: false },
          orderBy: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
          take: 200,
          select: OFFICE_LISTING_PROPERTY_SELECT,
        },
      },
    });

    if (!identity || !identity.officeData) {
      throw new NotFoundException('المكتب غير موجود');
    }

    const officeData = identity.officeData;

    const [stats, responseTime] = await Promise.all([
      this.identityStats.getOne(identity.id),
      this.identityStats.getResponseTime(identity.id),
    ]);

    // «إضافة خدمة» rows carry the office's own description
    const serviceRows = await this.prisma.companyService.findMany({
      where: { identityId: identity.id, isHidden: false },
      select: { title: true, description: true },
    });
    const described = new Map(
      serviceRows
        .filter((row) => row.title && row.description)
        .map((row) => [row.title!, row.description!]),
    );
    const formattedServices = formatServiceList(
      officeData.services,
      officeData.name,
    ).map((service) => ({
      ...service,
      description: described.get(service.title) ?? service.description,
    }));

    return {
      id: identity.id,
      userId: identity.userId,
      name: officeData.name,
      logoUrl: officeData.logoUrl,
      coverUrl: officeData.coverUrl ?? null,
      isVerified: officeData.isVerified,
      // The website shows a shared profile only when the directory lists it
      isListed: isListed(officeData.status, identity.user),
      isActiveNow: stats.presence.isOnline,
      lastSeenAt: stats.presence.lastSeenAt,
      rating: stats.rating,
      reviewsCount: stats.reviewsCount,
      responseTime,
      bio: officeData.about,
      location: readableLocation(officeData.hqLocation),
      // The address opens the map at this point; null when the address
      // wasn't picked on the map
      latitude: officeData.latitude ?? null,
      longitude: officeData.longitude ?? null,
      licenseNumber: officeData.licenseNumber,
      listingsCount: identity.properties.length,
      servicesCount: formattedServices.length,
      instagramUrl: null,
      twitterUrl: null,
      // The persona's contact number (its own, or the account's)
      phone: contactPhoneOf(identity, identity.user),
      // Companies and offices are reached by phone or in-app chat only
      whatsapp: null,
      // مواعيد العمل as the office set them (null: not set yet)
      workingHours: officeData.workingHours ?? null,
      services: formattedServices,
      properties: formatOfficeListings(
        identity.properties,
        officeData.name,
        officeData,
      ),
    };
  }
}

/**
 * Whether the public lists show this company or office: approved, and its
 * account neither suspended nor blocked (as findCompanies / findOffices).
 */
function isListed(
  status: string,
  user: { isDisabled: boolean; isBlocked: boolean },
): boolean {
  return status === 'APPROVED' && !user.isDisabled && !user.isBlocked;
}

type CompanyCard = Awaited<
  ReturnType<ProviderCardsService['formatCompanyCards']>
>[number];

// Stable sort, so ties keep the newest-first order they arrive in
export function sortCompanyCards(
  cards: CompanyCard[],
  sort: CompanySort,
): CompanyCard[] {
  const byRating = (a: CompanyCard, b: CompanyCard) =>
    a.rating - b.rating || a.reviewsCount - b.reviewsCount;
  const compare: Record<
    CompanySort,
    ((a: CompanyCard, b: CompanyCard) => number) | null
  > = {
    NEWEST: null,
    RATING_DESC: (a, b) => byRating(b, a),
    RATING_ASC: byRating,
    PROJECTS_DESC: (a, b) => Number(b.projectsCount) - Number(a.projectsCount),
  };
  const fn = compare[sort];
  return fn ? [...cards].sort(fn) : cards;
}

/**
 * «مكاتب عقارية» and «شركات» by default (owner): verified first, then the
 * highest rated, then the most reviewed. Stable, so ties keep the
 * newest-first order they arrive in.
 */
export function orderOfficesForDirectory<
  T extends { isVerified: boolean; rating: number; reviewsCount: number },
>(offices: T[]): T[] {
  return [...offices].sort(
    (a, b) =>
      Number(b.isVerified) - Number(a.isVerified) ||
      b.rating - a.rating ||
      b.reviewsCount - a.reviewsCount,
  );
}
