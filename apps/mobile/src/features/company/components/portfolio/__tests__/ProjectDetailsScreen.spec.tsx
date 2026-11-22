import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { act, fireEvent, render } from '@testing-library/react-native';
import { router } from 'expo-router';

import { companyService } from '@/shared/api/company.service';

import ProjectDetailsScreen from '../ProjectDetailsScreen';

let mockParams: { id: string } = { id: 'p1' };
jest.mock('expo-router', () => {
  const router = { push: jest.fn(), back: jest.fn() };
  return {
    router,
    useRouter: () => router,
    useLocalSearchParams: () => mockParams,
  };
});
jest.mock('@/shared/api/company.service', () => ({
  companyService: {
    getMyProjects: jest.fn(),
    updateProject: jest.fn().mockResolvedValue({}),
    deleteProject: jest.fn().mockResolvedValue({}),
  },
}));
jest.mock('@/shared/store/useAuthStore', () => {
  const state = { token: 'token', refreshProfile: jest.fn() };
  const useAuthStore = (selector?: (s: typeof state) => unknown) =>
    selector ? selector(state) : state;
  return { useAuthStore };
});
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
// The delete confirmation, reduced to its confirm
jest.mock('@/features/individual/components/activity/offers/ConfirmActionSheet', () => {
  const { forwardRef } = jest.requireActual('react');
  const { Text } = jest.requireActual('react-native');
  return forwardRef(function MockConfirm(props: { onConfirm: () => void }, _ref: unknown) {
    return <Text onPress={props.onConfirm}>تأكيد الحذف</Text>;
  });
});

const api = companyService as jest.Mocked<typeof companyService>;
const project = {
  id: 'p1',
  title: 'فيلا المطلاع',
  description: 'وصف طويل '.repeat(30).trim(),
  images: ['https://cdn/a.jpg', 'https://cdn/b.jpg'],
  isHidden: false,
  createdAt: '2026-10-01T00:00:00.000Z',
};

const renderScreen = () =>
  render(
    <QueryClientProvider client={new QueryClient({ defaultOptions: { queries: { retry: false } } })}>
      <ProjectDetailsScreen />
    </QueryClientProvider>,
  );

// QA: a project could only be edited; the company couldn't see it as clients do
describe('«تفاصيل العمل» (company)', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    mockParams = { id: 'p1' };
    api.getMyProjects.mockResolvedValue([project]);
  });

  it('shows the photos, the title, the date and the whole description', async () => {
    const { findByTestId, getByTestId } = await renderScreen();
    expect(await findByTestId('project-details-title')).toHaveTextContent('فيلا المطلاع');
    expect(getByTestId('project-details-description')).toHaveTextContent(project.description);
    expect(getByTestId('project-details-photos-photo-1')).toBeTruthy();
  });

  it('«تعديل» opens the edit screen', async () => {
    const { findByTestId } = await renderScreen();
    await fireEvent.press(await findByTestId('project-details-edit'));
    expect(router.push).toHaveBeenCalledWith('/edit-project/p1');
  });

  it('hides it, and a hidden one says clients don’t see it', async () => {
    const { findByTestId } = await renderScreen();
    await act(async () => {
      fireEvent.press(await findByTestId('project-details-toggle-hidden'));
    });
    expect(api.updateProject).toHaveBeenCalledWith('p1', { isHidden: true });

    api.getMyProjects.mockResolvedValue([{ ...project, isHidden: true }]);
    const hidden = await renderScreen();
    expect(await hidden.findByTestId('project-details-hidden')).toBeTruthy();
  });

  it('deletes it after the confirmation and goes back', async () => {
    const { findByTestId, getByText } = await renderScreen();
    // The project first: before it loads there is nothing to delete
    await findByTestId('project-details-title');
    await act(async () => {
      fireEvent.press(getByText('تأكيد الحذف'));
    });
    expect(api.deleteProject).toHaveBeenCalledWith('p1');
    expect(router.back).toHaveBeenCalled();
  });

  it('a project that no longer exists says so', async () => {
    mockParams = { id: 'gone' };
    const { findByTestId } = await renderScreen();
    expect(await findByTestId('project-details-missing')).toBeTruthy();
  });
});
