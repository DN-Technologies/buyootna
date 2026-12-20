import type { OfficeDashboard } from '../../types';
import { officeHub } from '../officeHub';

const dashboard = (adsRemaining: number, freeAdsRemaining: number) =>
  ({ billing: { hasActivePackage: true, adsRemaining, freeAdsRemaining } }) as OfficeDashboard;

describe('officeHub', () => {
  it('the balance: package credits and free ads together', () => {
    const hub = officeHub({
      dashboard: dashboard(2, 1),
      isDashboardLoading: false,
      dashboardError: null,
      refetch: jest.fn(),
    });
    expect(hub.adBalance).toEqual({ status: 'ready', value: 3 });
    expect(hub.numbers).toEqual([expect.objectContaining({ key: 'adBalance', value: 3 })]);
  });

  it('loading, then failed: no number', () => {
    const refetch = jest.fn();
    const base = { dashboard: undefined, dashboardError: null, refetch };
    expect(officeHub({ ...base, isDashboardLoading: true }).adBalance).toMatchObject({
      status: 'loading',
    });
    const failed = officeHub({ ...base, isDashboardLoading: false, dashboardError: 'x' });
    expect(failed.numbers[0]).toMatchObject({ status: 'error', value: undefined });
    failed.numbers[0].retry?.();
    expect(refetch).toHaveBeenCalled();
  });
});
