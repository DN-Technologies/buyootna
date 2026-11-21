import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { render, waitFor } from '@testing-library/react-native';
import { Text } from 'react-native';

import { useAuthStore } from '@/shared/store/useAuthStore';

import { useCompanyVerification } from '../useCompanyVerification';
import { verificationService } from '../verification.service';

jest.mock('../verification.service', () => ({
  verificationService: { get: jest.fn() },
}));

function Probe() {
  const { state } = useCompanyVerification();
  return <Text testID="state">{state}</Text>;
}
const renderProbe = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <Probe />
    </QueryClientProvider>,
  );

// Owner: an office is verified like a company
describe('useCompanyVerification', () => {
  beforeEach(() => jest.clearAllMocks());

  it("loads an office's «طلب التوثيق» too", async () => {
    (verificationService.get as jest.Mock).mockResolvedValue({
      isVerified: false,
      request: { id: 'r1', status: 'PENDING' },
    });
    useAuthStore.setState({ activeIdentity: { id: 'office-1', type: 'OFFICE' } } as never);

    const screen = await renderProbe();
    await waitFor(() => expect(screen.getByTestId('state')).toHaveTextContent('pending'));
    expect(verificationService.get).toHaveBeenCalledWith('office-1');
  });

  it('asks nothing for a personal profile', async () => {
    useAuthStore.setState({ activeIdentity: { id: 'p-1', type: 'INDIVIDUAL' } } as never);
    await renderProbe();
    expect(verificationService.get).not.toHaveBeenCalled();
  });
});
