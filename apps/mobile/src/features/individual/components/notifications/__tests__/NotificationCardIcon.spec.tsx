import { render } from '@testing-library/react-native';

import { AppNotification } from '@/shared/api/notifications.service';

import NotificationCard from '../NotificationCard';

jest.mock('../icons/NotificationReceiptIcon', () => {
  const { View } = jest.requireActual('react-native');
  return function ReceiptIcon() {
    return <View testID="icon-receipt" />;
  };
});
jest.mock('../icons/NotificationHomeIcon', () => {
  const { View } = jest.requireActual('react-native');
  return function HomeIcon() {
    return <View testID="icon-home" />;
  };
});

const notice = (over: Partial<AppNotification>): AppNotification => ({
  id: 'n-1',
  userId: 'u-1',
  type: 'IDENTITY_APPROVED',
  title: '',
  body: '',
  identityId: null,
  isRead: false,
  createdAt: new Date().toISOString(),
  ...over,
});

const iconOf = async (n: AppNotification) => {
  const screen = await render(
    <NotificationCard notification={n} onPress={jest.fn()} onMenuPress={jest.fn()} />,
  );
  return screen.queryByTestId('icon-receipt') ? 'receipt' : 'home';
};

// Phase 3 (labels used as data): the invoice icon came from Arabic wording
// only, so an English invoice notice lost it
describe('NotificationCard icon', () => {
  it('shows the receipt for an invoice notice, whatever its language', async () => {
    expect(
      await iconOf(
        notice({ type: 'SERVICE_INVOICE', title: 'New service invoice', body: 'INV-1' }),
      ),
    ).toBe('receipt');
  });

  it('keeps the receipt for Arabic invoice and payment wording', async () => {
    expect(await iconOf(notice({ title: 'فاتورة خدمة جديدة' }))).toBe('receipt');
    expect(await iconOf(notice({ body: 'فاتورة INV-1' }))).toBe('receipt');
    expect(await iconOf(notice({ title: 'تم تأكيد دفع الفاتورة' }))).toBe('receipt');
  });

  it('shows the house for anything else, alert matches included', async () => {
    expect(await iconOf(notice({ title: 'تمت الموافقة على هويتك' }))).toBe('home');
    expect(
      await iconOf(notice({ type: 'ALERT_MATCH', title: 'فاتورة', body: 'فاتورة' })),
    ).toBe('home');
  });
});
