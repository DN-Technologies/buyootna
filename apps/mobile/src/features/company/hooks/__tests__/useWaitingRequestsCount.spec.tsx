import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { companyRequestsService } from '@/shared/api/companyRequests.service';
import { useAuthStore } from '@/shared/store/useAuthStore';

import { useWaitingRequestsCount } from '../useWaitingRequestsCount';

jest.mock('@/shared/api/companyRequests.service', () => ({
  companyRequestsService: { getMine: jest.fn() },
}));

function Probe() {
  return <Text testID="count">{useWaitingRequestsCount()}</Text>;
}
const renderProbe = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Probe />
    </QueryClientProvider>,
  );

// Owner: the الطلبات tab shows how many requests wait for the company
describe('useWaitingRequestsCount', () => {
  beforeEach(() => jest.clearAllMocks());

  it("adds the private and public requests it hasn't answered", async () => {
    useAuthStore.setState({ token: 't' } as never);
    (companyRequestsService.getMine as jest.Mock).mockImplementation(
      async ({ scope }: { scope: string }) =>
        scope === 'company' ? [{ id: 'p1' }, { id: 'p2' }] : [{ id: 'g1' }],
    );
    const screen = await renderProbe();
    await waitFor(() => expect(screen.getByTestId('count')).toHaveTextContent('3'));
    expect(companyRequestsService.getMine).toHaveBeenCalledWith({
      scope: 'company',
      status: 'pending',
      search: '',
    });
    expect(companyRequestsService.getMine).toHaveBeenCalledWith({
      scope: 'public',
      status: 'pending',
      search: '',
    });
  });

  it('asks nothing when signed out', async () => {
    useAuthStore.setState({ token: null } as never);
    const screen = await renderProbe();
    expect(screen.getByTestId('count')).toHaveTextContent('0');
    expect(companyRequestsService.getMine).not.toHaveBeenCalled();
  });
});
