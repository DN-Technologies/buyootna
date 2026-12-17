import { Injectable, NotFoundException } from '@nestjs/common';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { STORY_AUDIENCE_MAX_CLIENTS } from '../audience/story-audience.dto';
import { computeStoryAudience } from '../audience/story-audience.resolver';
import { findPriceDrop, type PriceDrop } from './price-drop.rules';

export interface PriceDropSuggestion {
  drop: PriceDrop | null;
  // «مهتمون سابقاً»: client-book entries who can see a private story
  interestedClientIds: string[];
}

/**
 * Business Stories B5: after a price goes down, what a «تخفيض السعر» story
 * would show, and which of the business's own clients asked about this ad
 * or one like it (same deal, category and governorate). Only suggested:
 * nothing is published or sent here.
 */
@Injectable()
export class PriceDropsService {
  constructor(private readonly prisma: PrismaService) {}

  async suggestion(
    actor: { identityId: string },
    propertyId: string,
    now = new Date(),
  ): Promise<PriceDropSuggestion> {
    const listing = await this.prisma.property.findFirst({
      where: { id: propertyId, identityId: actor.identityId },
      select: { type: true, category: true, governorateId: true },
    });
    if (!listing) throw new NotFoundException('الإعلان غير موجود');
    const drop = await findPriceDrop(
      this.prisma,
      propertyId,
      actor.identityId,
      now,
    );
    if (!drop) return { drop: null, interestedClientIds: [] };

    const alike = listing.governorateId
      ? await this.prisma.property.findMany({
          where: { identityId: actor.identityId, ...listing },
          select: { id: true },
        })
      : [];
    const leads = await this.prisma.lead.findMany({
      where: {
        businessIdentityId: actor.identityId,
        propertyId: {
          in: [...new Set([propertyId, ...alike.map((p) => p.id)])],
        },
        // Done with, one way or the other
        status: { notIn: ['CONVERTED', 'LOST'] },
      },
      select: { customerIdentityId: true },
    });
    if (leads.length === 0) return { drop, interestedClientIds: [] };
    const clients = await this.prisma.companyClient.findMany({
      where: {
        companyIdentityId: actor.identityId,
        clientIdentityId: { in: leads.map((l) => l.customerIdentityId) },
      },
      orderBy: { createdAt: 'desc' },
      take: STORY_AUDIENCE_MAX_CLIENTS,
      select: { id: true },
    });
    if (clients.length === 0) return { drop, interestedClientIds: [] };
    // Exactly who publishing to them would reach (blocked, disabled: out)
    const audience = await computeStoryAudience(this.prisma, actor.identityId, {
      mode: 'SELECTED',
      clientIds: clients.map((c) => c.id),
    });
    return {
      drop,
      interestedClientIds: audience?.members.map((m) => m.clientId) ?? [],
    };
  }
}
