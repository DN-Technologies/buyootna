import {
  BadRequestException,
  ConflictException,
  Injectable,
  NotFoundException,
  UnauthorizedException,
} from '@nestjs/common';
import { ListingStatus, ListingType, Prisma } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { AlertMatchingService } from '../../alerts/alert-matching.service';
import { CreatePropertyDto } from '../dto/create-property.dto';
import { UpdatePropertyDto } from '../dto/update-property.dto';
import { PriceHistoryService } from './price-history.service';
import { PropertiesQuotaService } from './properties-quota.service';
import { generateReferenceNumber } from './property-formatting.util';
import { assertApprovedProvider } from '../../identities/persona-rules';
import { assertCleanContent } from '../../../core/content-filter/content-filter';
import { addressDetailsWrite } from '../../../core/dto/address-details.dto';
import {
  categoryFieldOverrides,
  PRICE_QUALIFIER_MESSAGE,
  qualifiesPrice,
} from '../property-category-fields';

const DAY_MS = 24 * 60 * 60 * 1000;

function isUniqueViolation(error: unknown): boolean {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002'
  );
}

// Statuses the "مؤرشفة" tab shows, and the only ones that can be republished
const ARCHIVED_STATUSES: ListingStatus[] = [
  ListingStatus.EXPIRED,
  ListingStatus.CLOSED,
];

// The ad's free text, refused when it has a banned word (Guideline 1.2)
function assertAdTextClean(dto: UpdatePropertyDto): void {
  assertCleanContent(
    dto.description,
    dto.location,
    dto.additionalExpenses,
    dto.rentConditions,
  );
}

@Injectable()
export class PropertiesMutationsService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly quotaService: PropertiesQuotaService,
    private readonly alertMatching: AlertMatchingService,
    private readonly priceHistory: PriceHistoryService,
  ) {}

  // A listing just went live: notify matching alerts. Runs after the
  // transaction has committed and is not awaited -- it never throws, and a
  // slow or failed match must not hold up or fail the publish.
  private notifyAlertMatches(propertyId: string) {
    void this.alertMatching.notifyMatchesForProperty(propertyId);
  }

  // --- CREATE ---
  // A repeated request with the same submissionKey (a retry after a lost
  // response, a double tap) gets the ad it already created back instead of
  // spending the package a second time
  async create(identityId: string, dto: CreatePropertyDto) {
    assertAdTextClean(dto);
    const { submissionKey } = dto;
    if (submissionKey) {
      const replay = await this.findSubmission(identityId, submissionKey);
      if (replay) return replay;
    }
    try {
      return await this.createOnce(identityId, dto);
    } catch (error) {
      // Two identical requests raced: the loser's transaction (and its
      // spend) rolled back, so answer it with the winner's ad
      if (submissionKey && isUniqueViolation(error)) {
        const replay = await this.findSubmission(identityId, submissionKey);
        if (replay) return replay;
      }
      throw error;
    }
  }

  /**
   * The price must be clear and fixed (Ministry of Commerce, December 2024):
   * a company's or office's sale / rent ad has a price, and no ad qualifies
   * its price with «حد», «سوم» or «مراجعة». Checked whenever an ad goes or
   * stays live; drafts are free.
   */
  private async assertClearPrice(
    identityId: string,
    ad: {
      type?: ListingType | null;
      price?: number | null;
      description?: string | null;
    },
  ) {
    if (qualifiesPrice(ad.description)) {
      throw new BadRequestException({
        statusCode: 400,
        code: 'PRICE_NOT_CLEAR',
        message: PRICE_QUALIFIER_MESSAGE,
      });
    }
    if (ad.type !== ListingType.SALE && ad.type !== ListingType.RENT) return;
    if ((ad.price ?? 0) > 0) return;
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      select: { type: true },
    });
    if (identity?.type === 'COMPANY' || identity?.type === 'OFFICE') {
      throw new BadRequestException({
        statusCode: 400,
        code: 'PRICE_REQUIRED',
        message:
          'يجب أن يكون السعر واضحاً ومحدداً: أدخل سعر العقار قبل النشر (قرار وزارة التجارة، ديسمبر 2024).',
      });
    }
  }

  private async findSubmission(identityId: string, submissionKey: string) {
    const property = await this.prisma.property.findUnique({
      where: { identityId_submissionKey: { identityId, submissionKey } },
    });
    if (!property) return null;
    return {
      message:
        property.status === ListingStatus.DRAFT
          ? 'تم حفظ الاعلان كمسودة بنجاح.'
          : 'تم إضافة الاعلان بنجاح!',
      property,
    };
  }

  private async createOnce(identityId: string, dto: CreatePropertyDto) {
    const { isDraft, planSlotId, addressDetails, ...propertyData } = dto;
    const targetStatus = isDraft ? ListingStatus.DRAFT : ListingStatus.ACTIVE;

    if (!isDraft) {
      // A company/office under review may save drafts but not publish
      await assertApprovedProvider(this.prisma, identityId);
      await this.assertClearPrice(identityId, propertyData);
      const created = await this.prisma.$transaction(async (tx) => {
        const imagesCount = propertyData.images?.length || 0;
        const quota = await this.quotaService.resolvePublishQuota(
          identityId,
          planSlotId,
          imagesCount,
          tx,
        );

        const endDate = new Date(
          Date.now() + quota.durationDays * 24 * 60 * 60 * 1000,
        );
        const isFeatured = quota.featuredDays > 0;
        const featuredUntil =
          quota.featuredDays > 0
            ? new Date(Date.now() + quota.featuredDays * 24 * 60 * 60 * 1000)
            : null;
        const isPriority = quota.prioritySearch;

        let referenceNumber = 0;
        let isUnique = false;
        while (!isUnique) {
          referenceNumber = generateReferenceNumber();
          const existing = await tx.property.findUnique({
            where: { referenceNumber },
          });
          if (!existing) isUnique = true;
        }

        const newProperty = await tx.property.create({
          data: {
            ...propertyData,
            ...categoryFieldOverrides(propertyData.category, propertyData.type),
            ...addressDetailsWrite(addressDetails),
            referenceNumber,
            status: targetStatus,
            identityId,
            planSlotId: quota.planSlotId,
            endDate,
            isFeatured,
            featuredUntil,
            isPriority,
            publishedAt: new Date(),
          },
        });

        return {
          message: 'تم إضافة الاعلان بنجاح!',
          property: newProperty,
        };
      });
      this.notifyAlertMatches(created.property.id);
      return created;
    } else {
      let referenceNumber = 0;
      let isUnique = false;
      while (!isUnique) {
        referenceNumber = generateReferenceNumber();
        const existing = await this.prisma.property.findUnique({
          where: { referenceNumber },
        });
        if (!existing) isUnique = true;
      }

      const draftProperty = await this.prisma.property.create({
        data: {
          ...propertyData,
          ...categoryFieldOverrides(propertyData.category, propertyData.type),
          ...addressDetailsWrite(addressDetails),
          referenceNumber,
          status: targetStatus,
          identityId,
          planSlotId:
            planSlotId && planSlotId !== 'FREE_QUOTA' ? planSlotId : null,
        },
      });

      return {
        message: 'تم حفظ الاعلان كمسودة بنجاح.',
        property: draftProperty,
      };
    }
  }

  // --- UPDATE ---
  async update(identityId: string, propertyId: string, dto: UpdatePropertyDto) {
    assertAdTextClean(dto);
    const existingProperty = await this.verifyOwnership(identityId, propertyId);
    const {
      isDraft,
      planSlotId,
      addressDetails,
      // submissionKey only identifies a create; an edit never stores one
      // eslint-disable-next-line @typescript-eslint/no-unused-vars
      submissionKey,
      ...updateData
    } = dto;

    // The category decides which fields an ad has; an edit keeps them clear
    const fieldOverrides = categoryFieldOverrides(
      updateData.category ?? existingProperty.category,
      updateData.type ?? existingProperty.type,
    );

    const isPublishingDraft =
      existingProperty.status === 'DRAFT' && isDraft === false;

    if (isPublishingDraft) {
      await assertApprovedProvider(this.prisma, identityId);
      await this.assertClearPrice(identityId, {
        ...existingProperty,
        ...updateData,
      });
      const published = await this.prisma.$transaction(async (tx) => {
        // Claim the draft first: of two publish requests for it, only one
        // spends a credit; the other finds it already live
        const claimed = await tx.property.updateMany({
          where: { id: propertyId, status: ListingStatus.DRAFT },
          data: { status: ListingStatus.ACTIVE },
        });
        if (claimed.count === 0) {
          return {
            message: 'تم نشر الإعلان بنجاح!',
            property: await tx.property.findUniqueOrThrow({
              where: { id: propertyId },
            }),
          };
        }

        const imagesToCheck = updateData.images || existingProperty.images;
        const imagesCount = imagesToCheck?.length || 0;

        const quota = await this.quotaService.resolvePublishQuota(
          identityId,
          planSlotId || existingProperty.planSlotId,
          imagesCount,
          tx,
        );

        const endDate = new Date(
          Date.now() + quota.durationDays * 24 * 60 * 60 * 1000,
        );
        const isFeatured = quota.featuredDays > 0;
        const featuredUntil =
          quota.featuredDays > 0
            ? new Date(Date.now() + quota.featuredDays * 24 * 60 * 60 * 1000)
            : null;
        const isPriority = quota.prioritySearch;

        const publishedProperty = await tx.property.update({
          where: { id: propertyId },
          data: {
            ...updateData,
            ...fieldOverrides,
            ...addressDetailsWrite(addressDetails),
            status: ListingStatus.ACTIVE,
            planSlotId: quota.planSlotId,
            endDate,
            isFeatured,
            featuredUntil,
            isPriority,
            publishedAt: new Date(),
          },
        });

        return {
          message: 'تم نشر الإعلان بنجاح!',
          property: publishedProperty,
        };
      });
      this.notifyAlertMatches(published.property.id);
      return published;
    }

    let newStatus = existingProperty.status;
    if (isDraft === true) newStatus = ListingStatus.DRAFT;
    // Editing an archived ad keeps it archived: going live again has to go
    // through renew(), which spends a credit and sets new dates
    if (
      isDraft === false &&
      existingProperty.status !== ListingStatus.DRAFT &&
      !ARCHIVED_STATUSES.includes(existingProperty.status)
    )
      newStatus = ListingStatus.ACTIVE;

    if (
      newStatus === ListingStatus.ACTIVE &&
      existingProperty.status !== ListingStatus.ACTIVE
    ) {
      await assertApprovedProvider(this.prisma, identityId);
    }
    // A live ad stays within the price rule when it is edited
    if (newStatus === ListingStatus.ACTIVE) {
      await this.assertClearPrice(identityId, {
        ...existingProperty,
        ...updateData,
      });
    }

    const updatedProperty = await this.prisma.property.update({
      where: { id: propertyId },
      data: {
        ...updateData,
        ...fieldOverrides,
        ...addressDetailsWrite(addressDetails),
        status: newStatus,
      },
    });

    if (
      newStatus === ListingStatus.ACTIVE &&
      existingProperty.status !== ListingStatus.ACTIVE
    ) {
      this.notifyAlertMatches(propertyId);
    }
    // Live before and after: a price people saw (Business Stories B5)
    if (
      newStatus === ListingStatus.ACTIVE &&
      existingProperty.status === ListingStatus.ACTIVE
    ) {
      await this.priceHistory.record(
        identityId,
        propertyId,
        existingProperty,
        updatedProperty,
      );
    }

    return {
      message: 'تم تحديث الإعلان بنجاح',
      property: updatedProperty,
    };
  }

  // --- DELETE ---
  async remove(identityId: string, propertyId: string, reason?: string) {
    await this.verifyOwnership(identityId, propertyId);

    if (reason) {
      await this.prisma.propertyDeletionLog.create({
        data: {
          propertyId,
          identityId,
          reason,
        },
      });
    }

    await this.prisma.property.delete({
      where: { id: propertyId },
    });

    return { message: 'تم حذف الإعلان بنجاح' };
  }

  // --- ARCHIVE PROPERTY ---
  async archive(identityId: string, propertyId: string) {
    await this.verifyOwnership(identityId, propertyId);
    const updated = await this.prisma.property.update({
      where: { id: propertyId },
      data: { status: ListingStatus.EXPIRED },
    });
    return {
      message: 'تم أرشفة الإعلان بنجاح',
      property: updated,
    };
  }

  // --- CLOSE (تم البيع) ---
  /**
   * The owner marks a live ad as done (sold, rented or swapped): it leaves
   * the market for the archive, where it can be republished.
   */
  async close(identityId: string, propertyId: string) {
    await this.verifyOwnership(identityId, propertyId);
    const closed = await this.prisma.property.updateMany({
      where: { id: propertyId, identityId, status: ListingStatus.ACTIVE },
      data: { status: ListingStatus.CLOSED },
    });
    if (closed.count === 0) {
      throw new BadRequestException('يمكن إغلاق الإعلانات النشطة فقط');
    }
    return { message: 'تم نقل الإعلان إلى المؤرشفة' };
  }

  // --- BULK (hide / show / delete many) ---
  /**
   * Many of the caller's own ads at once, in one statement: ids of anyone
   * else's ads are simply not matched.
   */
  async bulk(
    identityId: string,
    action: 'hide' | 'show' | 'delete',
    ids: string[],
  ) {
    const where = { id: { in: ids }, identityId };
    const { count } =
      action === 'delete'
        ? await this.prisma.property.deleteMany({ where })
        : await this.prisma.property.updateMany({
            where,
            data: { isHidden: action === 'hide' },
          });
    return { count };
  }

  // --- RENEW PROPERTY ---
  /**
   * Republishes an archived (expired/closed) ad, spending one credit: the
   * picked wallet slot, or the free ad / only slot when none is given.
   * The ad is claimed back to ACTIVE before the credit is spent, so two
   * concurrent requests can't both spend one; if spending fails the whole
   * transaction rolls back and the ad stays archived.
   */
  async renew(identityId: string, propertyId: string, planSlotId?: string) {
    const property = await this.verifyOwnership(identityId, propertyId);
    if (!ARCHIVED_STATUSES.includes(property.status)) {
      throw new BadRequestException('يمكن إعادة نشر الإعلانات المؤرشفة فقط');
    }
    await assertApprovedProvider(this.prisma, identityId);
    // Going live again: within today's price rule
    await this.assertClearPrice(identityId, property);
    const imagesCount = property.images?.length || 0;

    const renewed = await this.prisma.$transaction(async (tx) => {
      const claimed = await tx.property.updateMany({
        where: { id: propertyId, status: { in: ARCHIVED_STATUSES } },
        data: { status: ListingStatus.ACTIVE },
      });
      if (claimed.count === 0) {
        throw new ConflictException('تمت إعادة نشر هذا الإعلان بالفعل');
      }

      const quota = await this.quotaService.resolvePublishQuota(
        identityId,
        planSlotId,
        imagesCount,
        tx,
      );

      const now = Date.now();
      const updated = await tx.property.update({
        where: { id: propertyId },
        data: {
          status: ListingStatus.ACTIVE,
          planSlotId: quota.planSlotId,
          publishedAt: new Date(now),
          endDate: new Date(now + quota.durationDays * DAY_MS),
          isFeatured: quota.featuredDays > 0,
          featuredUntil:
            quota.featuredDays > 0
              ? new Date(now + quota.featuredDays * DAY_MS)
              : null,
          isPriority: quota.prioritySearch,
        },
      });

      return {
        message: 'تم تجديد نشر الإعلان بنجاح',
        property: updated,
      };
    });
    this.notifyAlertMatches(propertyId);
    return renewed;
  }

  // --- HELPER: Verify Ownership ---
  async verifyOwnership(identityId: string, propertyId: string) {
    const property = await this.prisma.property.findUnique({
      where: { id: propertyId },
    });

    if (!property) {
      throw new NotFoundException('العقار غير موجود');
    }

    if (property.identityId !== identityId) {
      throw new UnauthorizedException('لا تملك صلاحية تعديل هذا الإعلان');
    }

    return property;
  }
}
