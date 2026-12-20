import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';

import type { Lead, LeadDetail } from '@/shared/api/leads.service';

import LeadDetailScreen from '../leads/LeadDetailScreen';
import { leadSubject } from '../leads/LeadParts';
import LeadsScreen from '../leads/LeadsScreen';

// Business Stories C4 «العملاء المحتملون»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: mockDismiss }));
    return <View>{props.children}</View>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => <View>{children}</View>,
    BottomSheetScrollView: ScrollView,
    BottomSheetTextInput: (props: any) => <TextInput {...props} />,
  };
});
const mockDismiss = jest.fn();
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
const mockRouter = { push: jest.fn(), back: jest.fn() };
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => ({ id: 'lead-1' }),
}));
let mockFlag = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => mockFlag }));
const mockAlert = jest.fn();
jest.mock('@/shared/utils/alert', () => ({ showAlert: (...a: unknown[]) => mockAlert(...a) }));
const mockCreateConversation = jest.fn();
jest.mock('@/shared/api/chat.service', () => ({
  chatService: { createConversation: (...a: unknown[]) => mockCreateConversation(...a) },
}));

const lead = (over: Partial<Lead> = {}): Lead => ({
  id: 'lead-1',
  status: 'INTERESTED',
  customer: { identityId: 'cust', name: 'سارة', avatarUrl: null },
  property: {
    id: 'prop',
    type: 'SALE',
    category: 'APARTMENT',
    location: 'السالمية',
    coverUrl: null,
    active: true,
  },
  firstStory: { id: 'story', publishedAt: '2026-12-07T10:00:00Z' },
  clientId: null,
  createdAt: '2026-12-08T10:00:00Z',
  updatedAt: '2026-12-08T11:00:00Z',
  ...over,
});
const detail = (over: Partial<LeadDetail> = {}): LeadDetail => ({
  ...lead(),
  activities: [
    { id: 'a1', from: null, to: 'INTERESTED', kind: 'INTERESTED', note: null, at: '2026-12-08T10:00:00Z' },
    {
      id: 'a2',
      from: 'INTERESTED',
      to: 'QUALIFIED',
      kind: 'MANUAL',
      note: 'ميزانية مناسبة',
      at: '2026-12-08T11:00:00Z',
    },
  ],
  ...over,
});

let mockLeads = { leads: [lead()], counts: { ALL: 3, INTERESTED: 2, CONVERSATION: 1 } as Record<string, number>, isLoading: false, isError: false };
const mockUseLeads = jest.fn();
let mockLead: LeadDetail | undefined = detail();
const mockSetStatus = jest.fn();
const mockAdd = jest.fn();
jest.mock('../leads/useLeads', () => ({
  useLeads: (tab: string) => {
    mockUseLeads(tab);
    return {
      ...mockLeads,
      isRefetching: false,
      refetch: jest.fn(),
      loadMore: jest.fn(),
      loadingMore: false,
    };
  },
  useLead: () => ({ data: mockLead, isError: false, refetch: jest.fn() }),
  useLeadMutations: () => ({
    setStatus: { mutateAsync: mockSetStatus, isPending: false },
    addToClients: { mutateAsync: mockAdd, isPending: false },
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockLeads = { leads: [lead()], counts: { ALL: 3, INTERESTED: 2, CONVERSATION: 1 }, isLoading: false, isError: false };
  mockLead = detail();
});

describe('LeadsScreen', () => {
  it('shows the stage chips with counts and the leads; a row opens the lead', async () => {
    await render(<LeadsScreen />);
    expect(screen.getByText('الكل 3')).toBeTruthy();
    expect(screen.getByText('مهتم 2')).toBeTruthy();
    expect(screen.getByText('محادثة 1')).toBeTruthy();
    // A stage with none: no number
    expect(screen.getByText('خسارة')).toBeTruthy();
    expect(screen.getByText('سارة')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('lead-row-lead-1'));
    expect(mockRouter.push).toHaveBeenCalledWith('/lead/lead-1');
  });

  it('a chip shows that stage only', async () => {
    await render(<LeadsScreen />);
    await fireEvent.press(screen.getByTestId('leads-tab-CONVERSATION'));
    expect(mockUseLeads).toHaveBeenLastCalledWith('CONVERSATION');
  });

  it('empty: says where leads come from', async () => {
    mockLeads = { ...mockLeads, leads: [], counts: { ALL: 0 } };
    await render(<LeadsScreen />);
    expect(screen.getByTestId('leads-empty')).toBeTruthy();
    expect(screen.getByText('يظهر هنا من يضغط «مهتم» أو يطلب تفاصيل من قصصك')).toBeTruthy();
  });

  it('«المطابقة» card on «الكل» with the flag on only (D3)', async () => {
    await render(<LeadsScreen />);
    expect(screen.queryByTestId('leads-matching-insights')).toBeNull();
    mockFlag = true;
    await render(<LeadsScreen />);
    await fireEvent.press(screen.getByTestId('leads-matching-insights'));
    expect(mockRouter.push).toHaveBeenCalledWith('/matching-insights');
    await fireEvent.press(screen.getByTestId('leads-tab-CONVERSATION'));
    expect(screen.queryByTestId('leads-matching-insights')).toBeNull();
    mockFlag = false;
  });

  it('error: retry', async () => {
    mockLeads = { ...mockLeads, leads: [], isError: true };
    await render(<LeadsScreen />);
    expect(screen.getByTestId('leads-error')).toBeTruthy();
  });
});

describe('leadSubject', () => {
  it('the listing, a gone listing, or the business', () => {
    expect(leadSubject(lead())).toContain('السالمية');
    expect(leadSubject(lead({ property: { ...lead().property!, active: false } }))).toContain(
      'الإعلان غير متاح',
    );
    expect(leadSubject(lead({ property: null }))).toBe('استفسار عام');
  });
});

describe('LeadDetailScreen', () => {
  it('shows who, the stage and the history with the note, newest first', async () => {
    await render(<LeadDetailScreen />);
    expect(screen.getByTestId('lead-name')).toHaveTextContent('سارة');
    expect(screen.getByText('تغيير الحالة: مؤهل')).toBeTruthy();
    expect(screen.getByText('ميزانية مناسبة')).toBeTruthy();
    expect(screen.getByText('ضغط «مهتم» على قصة')).toBeTruthy();
  });

  it('«محادثة» opens the chat about the listing', async () => {
    mockCreateConversation.mockResolvedValue({ id: 'conv-1' });
    await render(<LeadDetailScreen />);
    await fireEvent.press(screen.getByTestId('lead-chat'));
    await waitFor(() => expect(mockRouter.push).toHaveBeenCalledWith('/chat/conv-1'));
    expect(mockCreateConversation).toHaveBeenCalledWith('cust', 'prop');
  });

  it('«إضافة للعملاء» adds them to the client book', async () => {
    mockAdd.mockResolvedValue({ clientId: 'c-1' });
    await render(<LeadDetailScreen />);
    await fireEvent.press(screen.getByTestId('lead-add-client'));
    await waitFor(() =>
      expect(mockAlert).toHaveBeenCalledWith('', 'تمت الإضافة إلى قائمة العملاء'),
    );
  });

  it('once in the book: opens their page instead', async () => {
    mockLead = detail({ clientId: 'c-1' });
    await render(<LeadDetailScreen />);
    expect(screen.queryByTestId('lead-add-client')).toBeNull();
    await fireEvent.press(screen.getByTestId('lead-open-client'));
    expect(mockRouter.push).toHaveBeenCalledWith('/company-client/c-1');
  });

  it('«تغيير الحالة»: pick خسارة with a reason and save', async () => {
    mockSetStatus.mockResolvedValue(detail({ status: 'LOST' }));
    await render(<LeadDetailScreen />);
    expect(screen.getByTestId('lead-status-save')).toBeDisabled();
    // Only the hand-set stages are offered
    expect(screen.queryByTestId('lead-status-option-CONVERSATION')).toBeNull();
    await fireEvent.press(screen.getByTestId('lead-status-option-LOST'));
    await fireEvent.changeText(screen.getByTestId('lead-status-note'), ' اشترى من غيرنا ');
    await fireEvent.press(screen.getByTestId('lead-status-save'));
    await waitFor(() =>
      expect(mockSetStatus).toHaveBeenCalledWith({ status: 'LOST', note: 'اشترى من غيرنا' }),
    );
    expect(mockDismiss).toHaveBeenCalled();
  });
});
