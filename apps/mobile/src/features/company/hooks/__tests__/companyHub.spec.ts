import { companyHub } from '../companyHub';

const NOW = new Date('2026-12-20T12:00:00Z');
const query = (createdAt: string[], over = {}) => ({
  data: createdAt.map((c) => ({ createdAt: c })),
  isLoading: false,
  error: null as string | null,
  refetch: jest.fn(),
  ...over,
});

describe('companyHub', () => {
  it('«اليوم»: the private and public requests that arrived since Kuwait midnight', () => {
    const hub = companyHub(
      query(['2026-12-20T08:00:00Z', '2026-12-19T20:00:00Z']),
      query(['2026-12-19T21:30:00Z']),
      NOW,
    );
    expect(hub.type).toBe('COMPANY');
    expect(hub.numbers).toEqual([
      expect.objectContaining({ key: 'requestsToday', status: 'ready', value: 2 }),
    ]);
  });

  it('loading or failed: no number, and a retry for the failed list', () => {
    expect(companyHub(query([], { isLoading: true }), query([]), NOW).numbers[0]).toMatchObject({
      status: 'loading',
      value: undefined,
    });
    const failed = query([], { error: 'فشل' });
    const fine = query([]);
    const n = companyHub(fine, failed, NOW).numbers[0];
    expect(n).toMatchObject({ status: 'error', value: undefined });
    n.retry?.();
    expect(failed.refetch).toHaveBeenCalled();
    expect(fine.refetch).not.toHaveBeenCalled();
  });
});
