import { BadRequestException } from '@nestjs/common';

import type { StoriesService } from '../stories.service';
import {
  AUTHOR,
  NOW,
  pending,
  setupStoriesService,
  STORY,
} from './stories-service.harness';
import * as audienceResolver from '../../business-stories/audience/story-audience.resolver';
import { callArg } from './test-utils';

// The real lockKeys runs (against the mocked $executeRaw); only the
// approval check is stubbed
jest.mock('../../identities/persona-rules', () => ({
  ...jest.requireActual<Record<string, unknown>>(
    '../../identities/persona-rules',
  ),
  assertApprovedProvider: jest.fn(),
}));
jest.mock('../../company-subscriptions/company-subscription.rules', () => ({
  assertActiveCompanySubscription: jest.fn(),
}));

/** What Business Stories adds to publishing: a private audience (A1), a
 * poll (B2), questions (C3). */
describe('StoriesService: publishing with Business Stories', () => {
  const harness = setupStoriesService();
  const { prisma, media } = harness;
  let service: StoriesService;
  beforeEach(() => {
    service = harness.service;
  });

  describe('publish (Business Stories)', () => {
    beforeEach(() => {
      prisma.story.findUnique.mockResolvedValue(pending());
      media.checkImage.mockResolvedValue({
        ok: true,
        width: 1080,
        height: 1920,
      });
    });

    it('a private story: its people are resolved first, then written with the publish', async () => {
      const resolve = jest
        .spyOn(audienceResolver, 'resolveStoryAudience')
        .mockResolvedValue({
          audience: 'SELECTED',
          spec: { mode: 'SELECTED', clientIds: ['c1'], listIds: [] },
          members: [{ viewerIdentityId: 'client-ident', reason: 'client' }],
          excludedCount: 0,
        });
      const audience = { mode: 'SELECTED' as const, clientIds: ['c1'] };
      await service.publish(STORY, AUTHOR, { audience }, NOW);

      expect(resolve).toHaveBeenCalledWith(prisma, AUTHOR, audience);
      expect(
        callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany)
          .data,
      ).toMatchObject({
        audience: 'SELECTED',
        audienceSpec: { mode: 'SELECTED', clientIds: ['c1'], listIds: [] },
      });
      expect(prisma.storyAudienceMember.createMany).toHaveBeenCalledWith({
        data: [
          {
            storyId: STORY,
            viewerIdentityId: 'client-ident',
            reason: 'client',
          },
        ],
        skipDuplicates: true,
      });
      resolve.mockRestore();
    });

    it('an empty audience is refused before the file is checked', async () => {
      const resolve = jest
        .spyOn(audienceResolver, 'resolveStoryAudience')
        .mockRejectedValue(new BadRequestException('لا يوجد عملاء'));
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          { audience: { mode: 'ALL_CLIENTS' } },
          NOW,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
      resolve.mockRestore();
    });

    it('matches picked for another ad are refused before anything else (D2)', async () => {
      const resolve = jest.spyOn(audienceResolver, 'resolveStoryAudience');
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          {
            audience: {
              mode: 'SELECTED',
              match: { propertyId: 'other-ad', clientIds: ['c1'] },
            },
          },
          NOW,
        ),
      ).rejects.toThrow(
        new BadRequestException(audienceResolver.AUDIENCE_TEXT.otherListing),
      );
      expect(resolve).not.toHaveBeenCalled();
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
      resolve.mockRestore();
    });

    it('a poll is written with the publish, results shown unless the author said no (B2)', async () => {
      await service.publish(
        STORY,
        AUTHOR,
        { poll: { question: 'شقة أو فيلا؟', options: ['شقة', 'فيلا'] } },
        NOW,
      );
      expect(prisma.storyPoll.create).toHaveBeenCalledWith({
        data: {
          storyId: STORY,
          question: 'شقة أو فيلا؟',
          options: ['شقة', 'فيلا'],
          showResults: true,
        },
      });
    });

    it('a poll with banned words is refused before anything is written (B2)', async () => {
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          { poll: { question: 'سؤال', options: ['نعم', 'bitch'] } },
          NOW,
        ),
      ).rejects.toThrow(BadRequestException);
      expect(prisma.story.updateMany).not.toHaveBeenCalled();
      expect(prisma.storyPoll.create).not.toHaveBeenCalled();
    });

    it('«تخفيض السعر»: the server’s own prices are written (B5)', async () => {
      prisma.property.findFirst.mockResolvedValue({
        id: 'p',
        price: 80,
        priceChanges: [{ oldPrice: 100, newPrice: 80, changedAt: NOW }],
      });
      const propertyId = '33333333-3333-4333-8333-333333333333';
      await service.publish(
        STORY,
        AUTHOR,
        { propertyId, priceDrop: true },
        NOW,
      );
      expect(prisma.storyPriceDrop.create).toHaveBeenCalledWith({
        data: { storyId: STORY, oldPrice: 100, newPrice: 80 },
      });
    });

    it('raised again since: refused before the file is checked (B5)', async () => {
      prisma.property.findFirst.mockResolvedValue({
        id: 'p',
        price: 100,
        priceChanges: [{ oldPrice: 100, newPrice: 80, changedAt: NOW }],
      });
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          {
            propertyId: '33333333-3333-4333-8333-333333333333',
            priceDrop: true,
          },
          NOW,
        ),
      ).rejects.toThrow('لا يوجد تخفيض حالي');
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(prisma.storyPriceDrop.create).not.toHaveBeenCalled();
    });

    it('«فرصة استثمارية»: the rent a year is written, nothing else (B8)', async () => {
      prisma.property.findFirst.mockResolvedValue({ id: 'p' });
      const propertyId = '33333333-3333-4333-8333-333333333333';
      await service.publish(
        STORY,
        AUTHOR,
        { propertyId, investment: { rent: 500, period: 'MONTHLY' } },
        NOW,
      );
      expect(prisma.property.findFirst).toHaveBeenCalledWith({
        where: {
          id: propertyId,
          identityId: AUTHOR,
          status: 'ACTIVE',
          type: 'SALE',
        },
        select: { id: true },
      });
      expect(prisma.storyInvestment.create).toHaveBeenCalledWith({
        data: { storyId: STORY, annualRent: 6000 },
      });
    });

    it('figures without a live sale ad: refused before the file is checked (B8)', async () => {
      // Its own and live (a rent ad), but not for sale
      prisma.property.findFirst
        .mockResolvedValueOnce({ id: 'p' })
        .mockResolvedValueOnce(null);
      await expect(
        service.publish(
          STORY,
          AUTHOR,
          {
            propertyId: '33333333-3333-4333-8333-333333333333',
            investment: { rent: 6000, period: 'YEARLY' },
          },
          NOW,
        ),
      ).rejects.toThrow('إعلانات البيع النشطة');
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(prisma.storyInvestment.create).not.toHaveBeenCalled();
    });

    describe('«جولة فيديو» (B4)', () => {
      const video = () => {
        prisma.story.findUnique.mockResolvedValue(
          pending({
            mediaType: 'VIDEO',
            mediaContentType: 'video/mp4',
            posterKey: 'p.jpg',
          }),
        );
        media.checkVideo.mockResolvedValue({
          ok: true,
          width: 1080,
          height: 1920,
          durationMs: 30_000,
        });
      };

      it('writes the rooms sorted and trimmed, and drops the ones past the end', async () => {
        video();
        await service.publish(
          STORY,
          AUTHOR,
          {
            tour: {
              chapters: [
                { atMs: 20_000, label: ' المطبخ ' },
                { atMs: 5_000, label: 'الصالة' },
                { atMs: 45_000, label: 'السطح' },
              ],
            },
          },
          NOW,
        );
        expect(prisma.storyTour.create).toHaveBeenCalledWith({
          data: {
            storyId: STORY,
            chapters: [
              { atMs: 5_000, label: 'الصالة' },
              { atMs: 20_000, label: 'المطبخ' },
            ],
          },
        });
      });

      it('all past the end: no tour', async () => {
        video();
        await service.publish(
          STORY,
          AUTHOR,
          { tour: { chapters: [{ atMs: 40_000, label: 'السطح' }] } },
          NOW,
        );
        expect(prisma.storyTour.create).not.toHaveBeenCalled();
      });

      it('a photo story: refused before the file is checked', async () => {
        await expect(
          service.publish(
            STORY,
            AUTHOR,
            { tour: { chapters: [{ atMs: 0, label: 'الصالة' }] } },
            NOW,
          ),
        ).rejects.toThrow('الجولة متاحة لقصص الفيديو فقط');
        expect(media.checkImage).not.toHaveBeenCalled();
      });

      it('two rooms less than a second apart: refused', async () => {
        video();
        await expect(
          service.publish(
            STORY,
            AUTHOR,
            {
              tour: {
                chapters: [
                  { atMs: 1000, label: 'أ' },
                  { atMs: 1500, label: 'ب' },
                ],
              },
            },
            NOW,
          ),
        ).rejects.toThrow(BadRequestException);
        expect(media.checkVideo).not.toHaveBeenCalled();
      });
    });

    it('no figures: none written (B8)', async () => {
      await service.publish(STORY, AUTHOR, { caption: 'x' }, NOW);
      expect(prisma.storyInvestment.create).not.toHaveBeenCalled();
    });

    it('no poll: none written', async () => {
      await service.publish(STORY, AUTHOR, { caption: 'x' }, NOW);
      expect(prisma.storyPoll.create).not.toHaveBeenCalled();
    });

    it('questions opened at publish (C3)', async () => {
      await service.publish(STORY, AUTHOR, { questionsEnabled: true }, NOW);
      expect(
        callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany)
          .data,
      ).toMatchObject({ questionsEnabled: true });
    });

    it('questions stay closed unless asked for (C3)', async () => {
      await service.publish(STORY, AUTHOR, { caption: 'x' }, NOW);
      expect(
        callArg<{ data: Record<string, unknown> }>(prisma.story.updateMany)
          .data,
      ).not.toHaveProperty('questionsEnabled');
    });

    it('«وصول مبكر»: published private, its public copy scheduled for later (B7)', async () => {
      jest.spyOn(audienceResolver, 'resolveStoryAudience').mockResolvedValue({
        audience: 'ALL_CLIENTS',
        spec: { mode: 'ALL_CLIENTS', clientIds: [], listIds: [] },
        members: [{ viewerIdentityId: 'client-ident', reason: 'client' }],
        excludedCount: 0,
      });
      prisma.story.update.mockResolvedValue({
        ...pending(),
        identity: { userId: 'author-user' },
        width: 1080,
        height: 1920,
        durationMs: null,
        caption: null,
      });
      await service.publish(
        STORY,
        AUTHOR,
        { audience: { mode: 'ALL_CLIENTS' }, earlyAccessHours: 48 },
        NOW,
      );
      expect(prisma.story.update).toHaveBeenCalledWith(
        expect.objectContaining({
          where: { id: STORY },
          data: { publicAt: new Date(NOW.getTime() + 48 * 3600_000) },
        }),
      );
      expect(prisma.story.create).toHaveBeenCalledWith({
        data: expect.objectContaining({
          status: 'SCHEDULED',
          earlyAccessOfId: STORY,
          publishAt: new Date(NOW.getTime() + 48 * 3600_000),
        }) as unknown,
      });
    });

    it('«وصول مبكر» for everyone is refused before the file is checked (B7)', async () => {
      await expect(
        service.publish(STORY, AUTHOR, { earlyAccessHours: 24 }, NOW),
      ).rejects.toBeInstanceOf(BadRequestException);
      expect(media.checkImage).not.toHaveBeenCalled();
      expect(prisma.story.create).not.toHaveBeenCalled();
    });

    it('a story for everyone writes no audience', async () => {
      await service.publish(STORY, AUTHOR, { caption: 'x' }, NOW);
      expect(prisma.storyAudienceMember.createMany).not.toHaveBeenCalled();
    });
  });
});
