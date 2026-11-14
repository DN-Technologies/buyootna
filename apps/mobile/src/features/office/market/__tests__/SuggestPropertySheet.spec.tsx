import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, waitFor } from '@testing-library/react-native';

import { chatService } from '@/shared/api/chat.service';
import { showAlert } from '@/shared/utils/alert';
import type { PropertyDto } from '@/types/feed';

import SuggestPropertySheet, { contactsOf } from '../SuggestPropertySheet';

const mockSend = jest.fn();
jest.mock('@/shared/store/useChatStore', () => ({
  useChatStore: { getState: () => ({ sendMessage: mockSend }) },
}));
jest.mock('@/shared/api/chat.service', () => ({
  chatService: { getConversations: jest.fn() },
}));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
// Immediate, so the search reaches the query at once
jest.mock('@/shared/hooks/device/useDebounce', () => ({
  useDebounce: (value: unknown) => value,
}));

const person = (id: string, name: string, over: object = {}) => ({
  id,
  name,
  avatarUrl: '',
  ...over,
});
const conversations = [
  { id: 'c1', otherUser: person('u1', 'نواف الجارحي') },
  { id: 'c2', otherUser: person('u2', 'محمد العتيبي') },
  // The same person again (another ad's chat): one row
  { id: 'c3', otherUser: person('u1', 'نواف الجارحي') },
];

const property = {
  id: 'p1',
  images: ['https://img/1.jpg'],
  price: 150000,
  categoryLabel: 'عمارة',
  location: 'السالمية',
  listingType: 'SALE',
} as unknown as PropertyDto;

async function renderSheet() {
  const client = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={client}>
      <SuggestPropertySheet property={property} onDone={jest.fn()} />
    </QueryClientProvider>,
  );
}

// Figma 4494:150036 «اقترح العقار لعميل»
describe('SuggestPropertySheet', () => {
  beforeEach(() => {
    jest.clearAllMocks();
    (chatService.getConversations as jest.Mock).mockResolvedValue({
      data: conversations,
    });
    mockSend.mockReturnValue(true);
  });

  it("lists the office's clients from its chats, one row each", async () => {
    const { findByTestId, queryAllByText } = await renderSheet();

    expect(await findByTestId('suggest-property-contact-u1')).toBeTruthy();
    expect(await findByTestId('suggest-property-contact-u2')).toBeTruthy();
    expect(queryAllByText('نواف الجارحي')).toHaveLength(1);
  });

  it('«اقتراح العقار» waits for a client, then sends the ad to each one ticked', async () => {
    const { findByTestId, getByTestId } = await renderSheet();
    await findByTestId('suggest-property-contact-u1');

    expect(
      getByTestId('suggest-property-send').props.accessibilityState,
    ).toEqual({ disabled: true });

    await fireEvent.press(getByTestId('suggest-property-contact-u1'));
    await fireEvent.press(getByTestId('suggest-property-contact-u2'));
    await fireEvent.press(getByTestId('suggest-property-send'));

    expect(mockSend).toHaveBeenCalledTimes(2);
    expect(mockSend).toHaveBeenCalledWith(
      'c1',
      expect.objectContaining({
        type: 'PROPERTY',
        propertyId: 'p1',
        property: expect.objectContaining({
          id: 'p1',
          imageUrl: 'https://img/1.jpg',
          price: 150000,
          location: 'السالمية',
        }),
      }),
    );
    expect(mockSend).toHaveBeenCalledWith('c2', expect.anything());
    expect(showAlert).toHaveBeenCalledWith(
      'تم اقتراح العقار',
      'أُرسل العقار إلى 2 عملاء.',
    );
  });

  it('a tick pressed twice is undone', async () => {
    const { findByTestId, getByTestId } = await renderSheet();
    const row = await findByTestId('suggest-property-contact-u1');

    await fireEvent.press(row);
    expect(row.props.accessibilityState).toEqual({ checked: true });
    await fireEvent.press(getByTestId('suggest-property-contact-u1'));
    expect(
      getByTestId('suggest-property-contact-u1').props.accessibilityState,
    ).toEqual({ checked: false });
  });

  it('no connection: says so', async () => {
    mockSend.mockReturnValue(false);
    const { findByTestId, getByTestId } = await renderSheet();
    await fireEvent.press(await findByTestId('suggest-property-contact-u1'));
    await fireEvent.press(getByTestId('suggest-property-send'));

    expect(showAlert).toHaveBeenCalledWith('خطأ', expect.any(String));
  });

  it('searches the chats by what is typed', async () => {
    const { findByTestId, getByTestId } = await renderSheet();
    await findByTestId('suggest-property-contact-u1');

    await fireEvent.changeText(getByTestId('suggest-property-search'), 'محمد');
    await waitFor(() =>
      expect(chatService.getConversations).toHaveBeenLastCalledWith(1, 50, 'محمد'),
    );
  });

  it('no chats yet says how to start', async () => {
    (chatService.getConversations as jest.Mock).mockResolvedValue({ data: [] });
    const { findByTestId } = await renderSheet();
    expect(await findByTestId('suggest-property-empty')).toHaveTextContent(
      'لا توجد محادثات بعد',
      { exact: false },
    );
  });
});

describe('contactsOf', () => {
  it('keeps one row a person and drops someone it cannot write to', () => {
    expect(
      contactsOf([
        ...conversations,
        { id: 'c4', otherUser: person('u3', 'محذوف', { isAvailable: false }) },
      ]).map((c) => c.conversationId),
    ).toEqual(['c1', 'c2']);
  });
});
