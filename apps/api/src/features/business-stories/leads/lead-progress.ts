import type { LeadStatus, Prisma } from '@prisma/client';

/** How far a lead has come; LOST is set by a person and never moved. */
export const LEAD_ORDER: LeadStatus[] = [
  'VIEWED',
  'INTERESTED',
  'CONVERSATION',
  'VIEWING_REQUESTED',
  'QUALIFIED',
  'CONVERTED',
];

const rank = (status: LeadStatus) => LEAD_ORDER.indexOf(status);

/**
 * F-4: what a customer's action does to the business's lead for them and
 * that listing (or none): opens it at `to`, or moves it forward to `to`;
 * never back, and never out of LOST. Each change writes a LeadActivity
 * row naming the event that caused it.
 */
export async function advanceLead(
  tx: Prisma.TransactionClient,
  params: {
    businessIdentityId: string;
    customerIdentityId: string;
    propertyId: string | null;
    storyId: string;
    to: LeadStatus;
    sourceEventId: string;
  },
): Promise<'created' | 'moved' | 'kept'> {
  const lead = await tx.lead.findFirst({
    where: {
      businessIdentityId: params.businessIdentityId,
      customerIdentityId: params.customerIdentityId,
      propertyId: params.propertyId,
    },
    select: { id: true, status: true },
  });
  if (!lead) {
    await tx.lead.create({
      data: {
        businessIdentityId: params.businessIdentityId,
        customerIdentityId: params.customerIdentityId,
        propertyId: params.propertyId,
        firstStoryId: params.storyId,
        status: params.to,
        activities: {
          create: {
            from: null,
            to: params.to,
            sourceEventId: params.sourceEventId,
          },
        },
      },
    });
    return 'created';
  }
  if (lead.status === 'LOST' || rank(params.to) <= rank(lead.status)) {
    return 'kept';
  }
  await tx.lead.update({
    where: { id: lead.id },
    data: {
      status: params.to,
      activities: {
        create: {
          from: lead.status,
          to: params.to,
          sourceEventId: params.sourceEventId,
        },
      },
    },
  });
  return 'moved';
}
