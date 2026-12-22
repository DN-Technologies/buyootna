import { assertWithinLimits } from '../stories.rules';

const NOW = new Date('2026-12-23T10:00:00.000Z');

const db = (live: number, today: number) => ({
  story: {
    count: jest.fn().mockResolvedValueOnce(live).mockResolvedValueOnce(today),
  },
});

describe('assertWithinLimits: 20 live, 30 a day', () => {
  it('one story (as before): refused at 20 live or 30 today', async () => {
    await expect(
      assertWithinLimits(db(19, 29) as never, 'biz', NOW),
    ).resolves.toBeUndefined();
    await expect(
      assertWithinLimits(db(20, 0) as never, 'biz', NOW),
    ).rejects.toThrow('الأقصى من القصص');
    await expect(
      assertWithinLimits(db(0, 30) as never, 'biz', NOW),
    ).rejects.toThrow('الأقصى من القصص');
  });

  it('a collection (F5): all of them must fit', async () => {
    await expect(
      assertWithinLimits(db(15, 25) as never, 'biz', NOW, 5),
    ).resolves.toBeUndefined();
    await expect(
      assertWithinLimits(db(16, 0) as never, 'biz', NOW, 5),
    ).rejects.toThrow('الأقصى من القصص');
    await expect(
      assertWithinLimits(db(0, 26) as never, 'biz', NOW, 5),
    ).rejects.toThrow('الأقصى من القصص');
  });
});
