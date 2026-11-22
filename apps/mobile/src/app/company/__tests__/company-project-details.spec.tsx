import { render } from '@testing-library/react-native';

import { useCompanyDetails } from '@/shared/hooks/providers/useCompanyDetails';

import CompanyProjectDetailsPage from '../project/[projectId]';

jest.mock('expo-router', () => {
  const router = { push: jest.fn(), back: jest.fn() };
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: () => ({ projectId: 'p1', companyId: 'c1' }),
  };
});
jest.mock('@/shared/hooks/providers/useCompanyDetails', () => ({
  useCompanyDetails: jest.fn(),
}));

// QA: clients see a company's project in full, as the company previews it
describe('«تفاصيل العمل» (client)', () => {
  it("shows the company's project: photos, title, description, without actions", async () => {
    (useCompanyDetails as jest.Mock).mockReturnValue({
      isLoading: false,
      projects: [
        {
          id: 'p1',
          title: 'فيلا المطلاع',
          description: 'تشطيب كامل لفيلا من دورين',
          images: ['https://cdn/a.jpg'],
          completedDate: '2026-10',
        },
      ],
    });
    const { getByTestId, queryByTestId } = await render(<CompanyProjectDetailsPage />);
    expect(useCompanyDetails).toHaveBeenCalledWith('c1');
    expect(getByTestId('project-details-title')).toHaveTextContent('فيلا المطلاع');
    expect(getByTestId('project-details-description')).toHaveTextContent('تشطيب كامل لفيلا من دورين');
    expect(queryByTestId('project-details-edit')).toBeNull();
  });

  it('a project that is gone says so', async () => {
    (useCompanyDetails as jest.Mock).mockReturnValue({ isLoading: false, projects: [] });
    const { getByText } = await render(<CompanyProjectDetailsPage />);
    expect(getByText('لم يعد هذا العمل متاحاً')).toBeTruthy();
  });
});
