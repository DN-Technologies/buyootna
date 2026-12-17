import { Injectable, NotFoundException } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { IdentityStatsService } from 'src/core/trust-signals/identity-stats.service';
import { contactPhoneOf } from '../../identities/utils/contact-phone.util';
import {
  GetPropertiesFilterDto,
  type PropertySort,
  splitList,
} from '../dto/get-properties-filter.dto';
import {
  formatCompanies,
  formatDateToMonthYear,
  formatProperties,
  PROPERTY_FEED_INCLUDE,
} from './property-formatting.util';
import { notExpiredWhere, ownerActiveWhere } from './property-expiry.util';
import { isBlockedEitherWay } from '../../blocks/block.rules';
import {
  adContactWithOwnerPrefs,
  OWNER_CONTACT_PREFS_SELECT,
} from './ad-contact.rules';

// Stable orders for paginated lists: the id tiebreaker keeps ads with the
// same publish time from shifting between pages
function listOrder(
  sort: PropertySort,
): Prisma.PropertyOrderByWithRelationInput[] {
  if (sort === 'PRICE_DESC' || sort === 'PRICE_ASC') {
    return [
      {
        price: {
          sort: sort === 'PRICE_DESC' ? 'desc' : 'asc',
          nulls: 'last',
        },
      },
      { publishedAt: { sort: 'desc', nulls: 'last' } },
      { id: 'asc' },
    ];
  }
  if (sort === 'NEWEST' || sort === 'OLDEST') {
    return [
      {
        publishedAt: {
          sort: sort === 'NEWEST' ? 'desc' : 'asc',
          nulls: 'last',
        },
      },
      { id: 'asc' },
    ];
  }
  if (sort === 'FEATURED') {
    return [
      { isFeatured: 'desc' },
      { publishedAt: { sort: 'desc', nulls: 'last' } },
      { id: 'asc' },
    ];
  }
  if (sort === 'MOST_VIEWED') {
    return [
      { views: 'desc' },
      { publishedAt: { sort: 'desc', nulls: 'last' } },
      { id: 'asc' },
    ];
  }
  return [
    { isPriority: 'desc' },
    { isFeatured: 'desc' },
    { publishedAt: { sort: 'desc', nulls: 'last' } },
    { id: 'asc' },
  ];
}

@Injectable()
export class PropertiesFeedService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identityStats: IdentityStatsService,
  ) {}

  // --- PUBLIC FEED ---
  // viewerUserId: the signed-in caller, whose blocked accounts' ads are left
  // out (Guideline 1.2)
  async getHomeFeed(viewerUserId?: string) {
    const [saleProperties, rentProperties, exchangeProperties, topCompanies] =
      await Promise.all([
        this.prisma.property.findMany({
          where: {
            type: 'SALE',
            status: 'ACTIVE',
            isHidden: false,
            ...notExpiredWhere(),
            ...ownerActiveWhere(viewerUserId),
          },
          orderBy: [
            { isPriority: 'desc' },
            { isFeatured: 'desc' },
            { publishedAt: { sort: 'desc', nulls: 'last' } },
          ],
          take: 5,
          include: PROPERTY_FEED_INCLUDE,
        }),

        this.prisma.property.findMany({
          where: {
            type: 'RENT',
            status: 'ACTIVE',
            isHidden: false,
            ...notExpiredWhere(),
            ...ownerActiveWhere(viewerUserId),
          },
          orderBy: [
            { isPriority: 'desc' },
            { isFeatured: 'desc' },
            { publishedAt: { sort: 'desc', nulls: 'last' } },
          ],
          take: 5,
          include: PROPERTY_FEED_INCLUDE,
        }),

        this.prisma.property.findMany({
          where: {
            type: 'EXCHANGE',
            status: 'ACTIVE',
            isHidden: false,
            ...notExpiredWhere(),
            ...ownerActiveWhere(viewerUserId),
          },
          orderBy: [
            { isPriority: 'desc' },
            { isFeatured: 'desc' },
            { publishedAt: { sort: 'desc', nulls: 'last' } },
          ],
          take: 5,
          include: PROPERTY_FEED_INCLUDE,
        }),

        // Top companies - using identity-based query
        this.prisma.identity.findMany({
          where: {
            type: 'COMPANY',
            companyData: {
              isNot: null,
              is: { status: 'APPROVED' },
            },
            user: { isDisabled: false, isBlocked: false },
          },
          orderBy: { createdAt: 'desc' },
          take: 5,
          include: {
            companyData: true,
          },
        }),
      ]);

    const companyIds = topCompanies.map((c) => c.id);
    const [companyStats, companyAds] = await Promise.all([
      this.identityStats.getStats(companyIds),
      this.prisma.property.groupBy({
        by: ['identityId'],
        where: { identityId: { in: companyIds } },
        _count: { _all: true },
      }),
    ]);

    return {
      sale: formatProperties(saleProperties),
      rent: formatProperties(rentProperties),
      exchange: formatProperties(exchangeProperties),
      companies: formatCompanies(
        topCompanies,
        companyStats,
        new Map(companyAds.map((a) => [a.identityId ?? '', a._count._all])),
      ),
    };
  }

  // --- PAGINATED FEED (For Infinite Scroll) ---
  async findAll(filters: GetPropertiesFilterDto, viewerUserId?: string) {
    const {
      type,
      page = 1,
      limit = 10,
      identityId,
      governorateId,
      areaId,
      category,
      minPrice,
      maxPrice,
      requestYear,
      requiredYear,
      sort = 'DEFAULT',
    } = filters;

    const skip = (page - 1) * limit;

    const whereClause: Prisma.PropertyWhereInput = {
      status: 'ACTIVE',
      isHidden: false,
      ...notExpiredWhere(),
      ...ownerActiveWhere(viewerUserId),
    };
    if (type) {
      whereClause.type = type;
    }
    if (identityId) {
      whereClause.identityId = identityId;
    }
    const governorateIds = splitList(governorateId);
    const areaIds = splitList(areaId);
    if (governorateIds) whereClause.governorateId = { in: governorateIds };
    if (areaIds) whereClause.areaId = { in: areaIds };
    if (category?.length) whereClause.category = { in: category };
    if (minPrice !== undefined || maxPrice !== undefined) {
      whereClause.price = {
        ...(minPrice !== undefined ? { gte: minPrice } : {}),
        ...(maxPrice !== undefined ? { lte: maxPrice } : {}),
      };
    }

    if (requestYear !== undefined) whereClause.requestYear = requestYear;
    if (requiredYear !== undefined) whereClause.requiredYear = requiredYear;

    const [properties, totalCount] = await Promise.all([
      this.prisma.property.findMany({
        where: whereClause,
        skip: skip,
        take: limit,
        orderBy: listOrder(sort),
        include: PROPERTY_FEED_INCLUDE,
      }),
      this.prisma.property.count({ where: whereClause }),
    ]);

    return {
      data: formatProperties(properties),
      meta: {
        total: totalCount,
        current: page,
        limit: limit,
        totalPages: Math.ceil(totalCount / limit),
        hasNextPage: page < Math.ceil(totalCount / limit),
      },
    };
  }

  // --- GET SINGLE PROPERTY BY ID ---
  async findOne(id: string, viewerUserId?: string) {
    const property = await this.prisma.property.findUnique({
      where: { id },
      include: {
        identity: {
          select: {
            id: true,
            userId: true,
            type: true,
            createdAt: true,
            useAccountPhone: true,
            contactPhone: true,
            user: {
              select: {
                isDisabled: true,
                isBlocked: true,
                name: true,
                avatarUrl: true,
                phone: true,
                ...OWNER_CONTACT_PREFS_SELECT,
              },
            },
            individualData: {
              select: { name: true, avatarUrl: true },
            },
            companyData: {
              select: { name: true, logoUrl: true, isVerified: true },
            },
            officeData: {
              select: {
                name: true,
                logoUrl: true,
                isVerified: true,
                licenseNumber: true,
                adsAllowCall: true,
              },
            },
          },
        },
      },
    });

    // An owner who suspended their account (or was blocked) has their ads
    // hidden -- the owner themselves is signed out while suspended
    const ownerUser = property?.identity?.user;
    if (!property || ownerUser?.isDisabled || ownerUser?.isBlocked) {
      throw new NotFoundException('عذراً، هذا العقار غير موجود أو تم حذفه');
    }
    // Nor is it shown across a block, either way, with the viewer
    const ownerUserId = property.identity?.userId;
    if (
      viewerUserId &&
      ownerUserId &&
      (await isBlockedEitherWay(this.prisma, viewerUserId, ownerUserId))
    ) {
      throw new NotFoundException('عذراً، هذا العقار غير موجود أو تم حذفه');
    }

    const identity = property.identity;
    const hostStats = identity
      ? await this.identityStats.getOne(identity.id)
      : { rating: 0, reviewsCount: 0 };
    const hostName =
      identity?.officeData?.name ||
      identity?.companyData?.name ||
      identity?.individualData?.name ||
      identity?.user?.name ||
      'مستخدم';
    // Individual identities often have no avatar of their own -- the photo
    // lives on the User row (same fallback as chat and admin reports)
    const hostAvatar =
      identity?.officeData?.logoUrl ||
      identity?.companyData?.logoUrl ||
      identity?.individualData?.avatarUrl ||
      identity?.user?.avatarUrl ||
      // No photo: the app draws its own avatar icon
      null;
    const isVerified =
      identity?.officeData?.isVerified ||
      identity?.companyData?.isVerified ||
      false;

    // «طرق التواصل», under the owner's «الخصوصية» switches: what's off
    // sends no number with the ad
    const { numbersVisible, ...contact } = adContactWithOwnerPrefs(
      property,
      identity?.type,
      identity?.user?.settings,
      // The office itself gets the ad as published: its edit form would
      // save the switch into the ad, and turning it back on do nothing
      viewerUserId && viewerUserId === ownerUserId
        ? null
        : identity?.officeData,
    );
    return {
      ...property,
      ...contact,
      // The account's own phone, its persona number and its switches never
      // go out raw: host.phone below is the one number people may see
      identity: identity ? withoutPrivateContact(identity) : identity,
      host: {
        id: identity?.id,
        name: hostName,
        avatarUrl: hostAvatar,
        joinedDate: identity ? formatDateToMonthYear(identity.createdAt) : '',
        isVerified,
        rating: hostStats.rating,
        reviewsCount: hostStats.reviewsCount,
        // The persona's contact number (its own, or the account's)
        phone:
          identity && numbersVisible
            ? contactPhoneOf(identity, identity.user)
            : null,
        role: identity?.type || 'INDIVIDUAL',
      },
      licenseNumber: identity?.officeData?.licenseNumber || undefined,
    };
  }

  // --- INCREMENT VIEW COUNT ---
  async incrementViews(id: string) {
    try {
      await this.prisma.property.update({
        where: { id },
        data: {
          views: {
            increment: 1,
          },
        },
      });
      return { success: true };
    } catch {
      return { success: false };
    }
  }
}

// The ad's identity as sent to viewers: no account phone, no persona
// contact number, no privacy switches
function withoutPrivateContact<
  I extends {
    contactPhone?: string | null;
    user?: Record<string, unknown> | null;
    officeData?: Record<string, unknown> | null;
  },
>(identity: I) {
  const safe: Record<string, unknown> = { ...identity };
  delete safe.contactPhone;
  if (identity.officeData) {
    const officeData = { ...identity.officeData };
    delete officeData.adsAllowCall;
    safe.officeData = officeData;
  }
  if (identity.user) {
    const user = { ...identity.user };
    delete user.phone;
    delete user.settings;
    safe.user = user;
  }
  return safe as Omit<I, 'contactPhone' | 'user'> & {
    user?: Record<string, unknown> | null;
  };
}
