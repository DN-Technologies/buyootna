import { Injectable, Logger } from '@nestjs/common';
import type { ListingType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { BUSINESS_STORIES_FLAG } from '../../business-stories/business-stories.flag';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';

interface Offer {
  type: ListingType;
  price: number | null;
}

/**
 * Business Stories B5: keeps each price change of a company's or office's
 * live ad, while the `business-stories` flag is on for it. Never throws:
 * the ad is already saved.
 */
@Injectable()
export class PriceHistoryService {
  private readonly logger = new Logger(PriceHistoryService.name);

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
  ) {}

  async record(
    identityId: string,
    propertyId: string,
    before: Offer,
    after: Offer,
  ): Promise<void> {
    const typeChanged = before.type !== after.type;
    if (!typeChanged && before.price === after.price) return;
    try {
      const owner = await this.prisma.identity.findUnique({
        where: { id: identityId },
        select: { type: true, userId: true },
      });
      if (owner?.type !== 'COMPANY' && owner?.type !== 'OFFICE') return;
      if (!(await this.flags.isEnabled(BUSINESS_STORIES_FLAG, owner.userId))) {
        return;
      }
      if (typeChanged) {
        // A rent next to the sale price it had is no discount: start over,
        // and take the old price off its stories
        await this.prisma.$transaction([
          this.prisma.listingPriceChange.deleteMany({ where: { propertyId } }),
          this.prisma.storyPriceDrop.deleteMany({
            where: { story: { propertyId } },
          }),
        ]);
        return;
      }
      // «سعر غير معلن» on either side: nothing a story could compare
      if (!before.price || !after.price) return;
      await this.prisma.listingPriceChange.create({
        data: { propertyId, oldPrice: before.price, newPrice: after.price },
      });
    } catch (error) {
      this.logger.error(
        `Price history of ${propertyId} failed`,
        error as Error,
      );
    }
  }
}
