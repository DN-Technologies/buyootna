import { requestMetrics } from './request-metrics';

const T0 = Date.UTC(2026, 11, 22, 12, 0, 0);

describe('requestMetrics.drainFinishedMinutes', () => {
  beforeEach(() => requestMetrics.clearForTests());

  it('gives each finished minute per route plus the total, once', () => {
    requestMetrics.record('GET /a', 200, 10, T0 + 1_000);
    requestMetrics.record('GET /a', 200, 30, T0 + 2_000);
    requestMetrics.record('GET /b', 500, 100, T0 + 3_000);
    requestMetrics.record('GET /b', 404, 5, T0 + 61_000);

    // During the second minute only the first is finished
    const first = requestMetrics.drainFinishedMinutes(T0 + 62_000);
    const at = new Date(T0);
    expect(first).toEqual(
      expect.arrayContaining([
        {
          minute: at,
          route: 'GET /a',
          requests: 2,
          errors4xx: 0,
          errors5xx: 0,
          p50Ms: 30,
          p95Ms: 30,
        },
        {
          minute: at,
          route: 'GET /b',
          requests: 1,
          errors4xx: 0,
          errors5xx: 1,
          p50Ms: 100,
          p95Ms: 100,
        },
        {
          minute: at,
          route: '',
          requests: 3,
          errors4xx: 0,
          errors5xx: 1,
          p50Ms: 30,
          p95Ms: 100,
        },
      ]),
    );
    expect(first).toHaveLength(3);
    expect(requestMetrics.drainFinishedMinutes(T0 + 62_000)).toEqual([]);

    const second = requestMetrics.drainFinishedMinutes(T0 + 125_000);
    expect(second.map((r) => [r.route, r.errors4xx])).toEqual(
      expect.arrayContaining([
        ['GET /b', 1],
        ['', 1],
      ]),
    );
  });

  it('keeps at most 15 unflushed minutes when nothing drains them', () => {
    for (let m = 0; m < 40; m++)
      requestMetrics.record('GET /a', 200, 1, T0 + m * 60_000);
    const rows = requestMetrics.drainFinishedMinutes(T0 + 41 * 60_000);
    expect(rows.filter((r) => r.route === '').length).toBeLessThanOrEqual(15);
  });
});
