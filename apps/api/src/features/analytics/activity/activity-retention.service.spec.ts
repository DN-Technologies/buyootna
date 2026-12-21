import {
  ActivityRetentionService,
  activityCutoffDay,
} from './activity-retention.service';

describe('ActivityRetentionService', () => {
  it('keeps 25 months, counted from the Kuwait day', () => {
    expect(activityCutoffDay(new Date('2026-12-20T09:00:00Z'))).toBe(
      '2024-11-20',
    );
    // 22:00 UTC on Dec 31 is already Jan 1 in Kuwait
    expect(activityCutoffDay(new Date('2026-12-31T22:00:00Z'))).toBe(
      '2024-12-01',
    );
  });

  it('deletes rows before the cutoff and never throws', async () => {
    const deleteMany = jest.fn().mockResolvedValue({ count: 3 });
    const service = new ActivityRetentionService({
      activityDay: { deleteMany },
    } as never);
    jest
      .spyOn(
        (service as unknown as { logger: { log: () => void } }).logger,
        'log',
      )
      .mockImplementation(() => undefined);
    await expect(service.prune(new Date('2026-12-20T09:00:00Z'))).resolves.toBe(
      3,
    );
    expect(deleteMany).toHaveBeenCalledWith({
      where: { day: { lt: new Date('2024-11-20T00:00:00Z') } },
    });

    deleteMany.mockRejectedValueOnce(new Error('down'));
    jest
      .spyOn(
        (service as unknown as { logger: { error: () => void } }).logger,
        'error',
      )
      .mockImplementation(() => undefined);
    await expect(service.prune()).resolves.toBe(0);
  });
});
