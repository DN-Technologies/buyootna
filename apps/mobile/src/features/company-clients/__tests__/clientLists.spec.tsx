import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import type { ClientList } from '@/shared/api/clientLists.service';
import type { CompanyClient } from '@/shared/api/companyClients.service';

import ClientInListsSheet from '../lists/ClientInListsSheet';
import ClientListScreen from '../lists/ClientListScreen';
import ClientListsScreen from '../lists/ClientListsScreen';
import PickClientsSheet from '../lists/PickClientsSheet';

// Business Stories A3 «القوائم»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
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
  useLocalSearchParams: () => ({ id: 'l-1' }),
}));
const mockAlert = jest.fn();
jest.mock('@/shared/utils/alert', () => ({ showAlert: (...a: unknown[]) => mockAlert(...a) }));

const list = (over: Partial<ClientList> = {}): ClientList => ({
  id: 'l-1',
  name: 'VIP',
  kind: 'VIP',
  color: null,
  memberCount: 2,
  createdAt: '2026-12-08T10:00:00Z',
  ...over,
});
const client = (id: string, name: string): CompanyClient => ({
  id,
  clientIdentityId: `p-${id}`,
  isExternal: false,
  name,
  internalName: null,
  color: null,
  status: 'ACTIVE',
  pinned: false,
  avatarUrl: null,
  phone: '96655502',
  email: null,
  requestsCount: 0,
  activeRequests: 0,
  completedRequests: 0,
  invoicesCount: 0,
  invoicesTotal: 0,
  lastDealtAt: '2026-11-20T10:00:00Z',
  createdAt: '2026-10-15T10:00:00Z',
  pinnedAt: null,
});

let mockLists: { lists: ClientList[]; suggestions: { kind: string; name: string }[] } = {
  lists: [],
  suggestions: [],
};
const mockM = {
  busy: false,
  create: jest.fn().mockResolvedValue(list()),
  rename: jest.fn().mockResolvedValue(list()),
  remove: jest.fn().mockResolvedValue(true),
  addMembers: jest.fn().mockResolvedValue(list()),
  removeMembers: jest.fn().mockResolvedValue(list()),
};
jest.mock('../lists/useClientLists', () => ({
  useClientLists: () => ({
    ...mockLists,
    isLoading: false,
    isError: false,
    isRefetching: false,
    refetch: jest.fn(),
  }),
  useClientListMutations: () => mockM,
}));
let mockMembers: CompanyClient[] = [];
let mockBook: CompanyClient[] = [];
jest.mock('../hooks/useCompanyClients', () => ({
  useCompanyClients: (listId?: string) => ({
    clients: listId ? mockMembers : mockBook,
    isLoading: false,
    isRefetching: false,
    refetch: jest.fn(),
  }),
}));

beforeEach(() => {
  jest.clearAllMocks();
  mockLists = { lists: [], suggestions: [] };
  mockMembers = [];
  mockBook = [];
});

describe('ClientListsScreen', () => {
  it('offers the suggested lists and makes one with a tap', async () => {
    mockLists = {
      lists: [],
      suggestions: [
        { kind: 'VIP', name: 'VIP' },
        { kind: 'INVESTORS', name: 'مستثمرون' },
      ],
    };
    await render(<ClientListsScreen />);
    expect(screen.getByTestId('client-lists-empty')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('client-lists-suggest-INVESTORS'));
    expect(mockM.create).toHaveBeenCalledWith('مستثمرون', 'INVESTORS');
  });

  it('shows each list with its size and opens it', async () => {
    mockLists = { lists: [list(), list({ id: 'l-2', name: 'إيجار', memberCount: 1 })], suggestions: [] };
    await render(<ClientListsScreen />);
    expect(screen.getByText('2 عملاء')).toBeTruthy();
    expect(screen.getByText('عميل واحد')).toBeTruthy();
    expect(screen.queryByTestId('client-lists-suggestions')).toBeNull();
    await fireEvent.press(screen.getByTestId('client-list-row-l-2'));
    expect(mockRouter.push).toHaveBeenCalledWith('/client-list/l-2');
  });

  it('makes a list with its own name', async () => {
    await render(<ClientListsScreen />);
    await fireEvent.changeText(screen.getByTestId('client-list-name'), '  مشترو الفروانية ');
    await fireEvent.press(screen.getByTestId('client-list-name-save'));
    expect(mockM.create).toHaveBeenCalledWith('مشترو الفروانية');
  });
});

describe('ClientListScreen', () => {
  it('lists the members and takes one out of the list after confirming', async () => {
    mockLists = { lists: [list()], suggestions: [] };
    mockMembers = [client('c-1', 'أحمد')];
    await render(<ClientListScreen />);
    expect(screen.getByTestId('client-row-c-1')).toBeTruthy();
    await fireEvent(screen.getByTestId('client-row-c-1'), 'longPress');
    const [, , buttons] = mockAlert.mock.calls[0] as [string, string, { onPress?: () => void }[]];
    buttons[1].onPress?.();
    expect(mockM.removeMembers).toHaveBeenCalledWith('l-1', ['c-1']);
  });

  it('says so when the list is empty', async () => {
    mockLists = { lists: [list({ memberCount: 0 })], suggestions: [] };
    await render(<ClientListScreen />);
    expect(screen.getByTestId('client-list-empty')).toBeTruthy();
  });
});

describe('PickClientsSheet', () => {
  it('offers only clients not in the list and adds the picked ones at once', async () => {
    const onAdd = jest.fn();
    await render(
      <PickClientsSheet
        ref={createRef()}
        clients={[client('c-1', 'أحمد'), client('c-2', 'سالم'), client('c-3', 'نورة')]}
        memberIds={new Set(['c-1'])}
        saving={false}
        onAdd={onAdd}
      />,
    );
    expect(screen.queryByTestId('client-list-pick-c-1')).toBeNull();
    await fireEvent.press(screen.getByTestId('client-list-pick-c-2'));
    await fireEvent.press(screen.getByTestId('client-list-pick-c-3'));
    expect(screen.getByText('إضافة (2)')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('client-list-pick-add'));
    expect(onAdd).toHaveBeenCalledWith(['c-2', 'c-3']);
  });

  it('says so when every client is already in the list', async () => {
    await render(
      <PickClientsSheet
        ref={createRef()}
        clients={[client('c-1', 'أحمد')]}
        memberIds={new Set(['c-1'])}
        saving={false}
        onAdd={jest.fn()}
      />,
    );
    expect(screen.getByTestId('client-list-pick-empty')).toBeTruthy();
  });
});

describe('ClientInListsSheet', () => {
  it('adds the client to an unticked list and takes it out of a ticked one', async () => {
    mockLists = {
      lists: [list({ hasClient: true }), list({ id: 'l-2', name: 'إيجار', hasClient: false })],
      suggestions: [],
    };
    await render(
      <ClientInListsSheet ref={createRef()} clientId="c-9" open onManage={jest.fn()} />,
    );
    await fireEvent.press(screen.getByTestId('client-in-list-l-1'));
    expect(mockM.removeMembers).toHaveBeenCalledWith('l-1', ['c-9']);
    await fireEvent.press(screen.getByTestId('client-in-list-l-2'));
    expect(mockM.addMembers).toHaveBeenCalledWith('l-2', ['c-9']);
  });
});
