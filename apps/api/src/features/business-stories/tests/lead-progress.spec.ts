import type { Prisma } from '@prisma/client';

import { advanceLead, LEAD_ORDER } from '../leads/lead-progress';

const base = {
  businessIdentityId: 'biz',
  customerIdentityId: 'cust',
  propertyId: 'prop',
  storyId: 'story',
  sourceEventId: 'ev',
};

function setup(existing: { id: string; status: string } | null) {
  const tx = {
    lead: {
      findFirst: jest.fn().mockResolvedValue(existing),
      create: jest.fn(),
      update: jest.fn(),
    },
  };
  return { tx, client: tx as unknown as Prisma.TransactionClient };
}

describe('advanceLead (F-4)', () => {
  it('order', () => {
    expect(LEAD_ORDER).toEqual([
      'VIEWED',
      'INTERESTED',
      'CONVERSATION',
      'VIEWING_REQUESTED',
      'QUALIFIED',
      'CONVERTED',
    ]);
  });

  it('opens a lead at the action’s stage, attributed to the story', async () => {
    const { tx, client } = setup(null);
    await expect(
      advanceLead(client, { ...base, to: 'CONVERSATION' }),
    ).resolves.toBe('created');
    expect(tx.lead.findFirst).toHaveBeenCalledWith({
      where: {
        businessIdentityId: 'biz',
        customerIdentityId: 'cust',
        propertyId: 'prop',
      },
      select: { id: true, status: true },
    });
    expect(tx.lead.create).toHaveBeenCalledWith({
      data: {
        businessIdentityId: 'biz',
        customerIdentityId: 'cust',
        propertyId: 'prop',
        firstStoryId: 'story',
        status: 'CONVERSATION',
        activities: {
          create: { from: null, to: 'CONVERSATION', sourceEventId: 'ev' },
        },
      },
    });
  });

  it('moves forward, with the step recorded', async () => {
    const { tx, client } = setup({ id: 'l1', status: 'INTERESTED' });
    await expect(
      advanceLead(client, { ...base, to: 'CONVERSATION' }),
    ).resolves.toBe('moved');
    expect(tx.lead.update).toHaveBeenCalledWith({
      where: { id: 'l1' },
      data: {
        status: 'CONVERSATION',
        activities: {
          create: {
            from: 'INTERESTED',
            to: 'CONVERSATION',
            sourceEventId: 'ev',
          },
        },
      },
    });
  });

  it.each([
    ['the same stage', 'CONVERSATION'],
    ['further along', 'QUALIFIED'],
    ['converted', 'CONVERTED'],
    ['lost (set by a person)', 'LOST'],
  ])('never back: %s stays', async (_label, status) => {
    const { tx, client } = setup({ id: 'l1', status });
    await expect(
      advanceLead(client, { ...base, to: 'CONVERSATION' }),
    ).resolves.toBe('kept');
    expect(tx.lead.update).not.toHaveBeenCalled();
    expect(tx.lead.create).not.toHaveBeenCalled();
  });
});
