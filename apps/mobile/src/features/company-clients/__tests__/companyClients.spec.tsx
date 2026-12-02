import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';

import { deliveryNote } from '@/features/company/components/create-invoice/useCreateInvoice';
import SendOptionsSheet from '@/features/company/components/invoice/SendOptionsSheet';
import type { CompanyClient } from '@/shared/api/companyClients.service';

import ClientActionsSheet from '../components/ClientActionsSheet';
import ClientListItem from '../components/ClientListItem';
import ClientStatusSheet from '../components/ClientStatusSheet';
import ExternalClientSheet from '../components/ExternalClientSheet';
import { activityLine, timeAgo } from '../constants';
import { parseContact } from '../contact';

// «قائمة العملاء» and the reworked «اصدار فاتورة» (Figma 11012-11191)

jest.mock('@gorhom/bottom-sheet', () => {
  const { TextInput, View } = require('react-native');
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
    BottomSheetTextInput: (props: any) => <TextInput {...props} />,
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

const mockAllowance = { data: undefined as unknown, isLoading: false };
jest.mock('@tanstack/react-query', () => ({
  useQuery: () => mockAllowance,
  useQueryClient: () => ({ invalidateQueries: jest.fn() }),
}));

const client = (over: Partial<CompanyClient> = {}): CompanyClient => ({
  id: 'cl-1',
  clientIdentityId: 'p-1',
  isExternal: false,
  name: 'محمد خالد',
  internalName: null,
  color: null,
  status: 'ACTIVE',
  pinned: false,
  avatarUrl: null,
  phone: '96655502',
  email: null,
  requestsCount: 3,
  activeRequests: 1,
  completedRequests: 0,
  invoicesCount: 4,
  invoicesTotal: 1000,
  lastDealtAt: '2026-11-20T10:00:00Z',
  createdAt: '2026-10-15T10:00:00Z',
  pinnedAt: null,
  ...over,
});

describe('helpers', () => {
  it('reads a phone or an email from one box, in English digits', () => {
    expect(parseContact('٩٩٨٨٧٧٦٦')).toEqual({ phone: '99887766' });
    expect(parseContact(' +965 9988 7766 ')).toEqual({ phone: '+96599887766' });
    expect(parseContact('Ib@Example.com')).toEqual({ email: 'ib@example.com' });
    expect(parseContact('1234')).toEqual({ error: 'رقم الهاتف غير صحيح' });
    expect(parseContact('a@b')).toEqual({ error: 'البريد الالكتروني غير صحيح' });
    expect(parseContact(' ')).toEqual({ error: 'أدخل رقم الهاتف أو البريد الالكتروني' });
  });

  it('words the row line and a note\'s age', () => {
    expect(activityLine(3, 4)).toBe('3 طلبات · 4 فواتير');
    expect(activityLine(1, 1)).toBe('1 طلب · 1 فاتورة');
    const now = new Date('2026-12-02T10:00:00Z');
    expect(timeAgo('2026-12-02T08:00:00Z', now)).toBe('اليوم');
    expect(timeAgo('2026-11-18T10:00:00Z', now)).toBe('منذ أسبوعين');
    expect(timeAgo('2026-10-01T10:00:00Z', now)).toBe('منذ شهرين');
  });

  it('says on the success sheet what didn\'t go out', () => {
    expect(deliveryNote({ email: 'sent', sms: 'sent' })).toBeNull();
    expect(deliveryNote({ email: 'limit', sms: 'no_allowance' })).toContain(
      'بلغت الحد اليومي',
    );
    expect(deliveryNote({ email: 'skipped', sms: 'no_allowance' })).toContain(
      'لا يوجد رصيد رسائل',
    );
  });
});

describe('ClientListItem (frame 11168-31848)', () => {
  it('shows the internal name, the line, the status, the pin and colour', async () => {
    const s = await render(
      <ClientListItem
        client={client({ internalName: 'محمد مشروع السالمية', pinned: true, color: '#7C3AED' })}
        onPress={jest.fn()}
      />,
    );
    expect(s.getByText('محمد مشروع السالمية')).toBeTruthy();
    expect(s.getByText('3 طلبات · 4 فواتير')).toBeTruthy();
    expect(s.getByText('نشط')).toBeTruthy();
    expect(s.getByTestId('client-pin-cl-1')).toBeTruthy();
    expect(s.getByTestId('client-color-dot-cl-1')).toBeTruthy();
  });
});

describe('ClientActionsSheet (frames 11124-242330 / 11168-31816)', () => {
  it('offers «اضافة اسم داخلي» until there is one, then «تمييز العميل»', async () => {
    const onAction = jest.fn();
    const ref = createRef<BottomSheetModal>();
    const first = await render(<ClientActionsSheet ref={ref} client={client()} onAction={onAction} />);
    expect(first.getByText('اضافة اسم داخلي')).toBeTruthy();
    expect(first.getByText('التثبيت في أعلى القائمة')).toBeTruthy();
    await fireEvent.press(first.getByTestId('client-action-remove'));
    expect(onAction).toHaveBeenCalledWith('remove');

    const named = await render(
      <ClientActionsSheet ref={ref} client={client({ internalName: 'x', pinned: true })} onAction={onAction} />,
    );
    expect(named.getByText('تمييز العميل')).toBeTruthy();
    expect(named.getByText('إلغاء التثبيت')).toBeTruthy();
  });
});

describe('ClientStatusSheet (frames 11180-61794 / 11189-61876)', () => {
  it('shows the current status and saves a new one', async () => {
    const onSave = jest.fn();
    const s = await render(
      <ClientStatusSheet ref={createRef()} client={client()} saving={false} onSave={onSave} />,
    );
    expect(s.getByText('الحالة الحالية')).toBeTruthy();
    expect(s.queryByTestId('client-status-option-ACTIVE')).toBeNull();
    expect(s.getByTestId('client-status-save')).toBeDisabled();
    await fireEvent.press(s.getByTestId('client-status-option-FEATURED'));
    await fireEvent.press(s.getByTestId('client-status-save'));
    expect(onSave).toHaveBeenCalledWith('FEATURED');
  });
});

describe('ExternalClientSheet (frame 11057-13478)', () => {
  it('checks the contact, then hands back the client', async () => {
    const onSubmit = jest.fn();
    const s = await render(<ExternalClientSheet ref={createRef()} onSubmit={onSubmit} />);
    await fireEvent.changeText(s.getByTestId('external-client-name'), 'ابراهيم');
    await fireEvent.changeText(s.getByTestId('external-client-contact'), '1234');
    await fireEvent.press(s.getByTestId('external-client-submit'));
    expect(onSubmit).not.toHaveBeenCalled();
    expect(s.getByText('رقم الهاتف غير صحيح')).toBeTruthy();

    await fireEvent.changeText(s.getByTestId('external-client-contact'), '99887766');
    await fireEvent.press(s.getByTestId('external-client-save'));
    await fireEvent.press(s.getByTestId('external-client-submit'));
    expect(onSubmit).toHaveBeenCalledWith({
      name: 'ابراهيم',
      phone: '99887766',
      saveToClients: true,
    });
  });
});

describe('SendOptionsSheet (owner, Q10 / Q24)', () => {
  const setup = (phone: string | null, email: string | null) => {
    const onSend = jest.fn();
    const utils = render(
      <SendOptionsSheet ref={createRef()} open phone={phone} email={email} sending={false} onSend={onSend} />,
    );
    return { utils, onSend };
  };

  it('shows the SMS left and sends both', async () => {
    mockAllowance.data = { total: 30, used: 12, remaining: 18, available: true, periodEndsAt: null };
    const { utils, onSend } = setup('99887766', 'ib@example.com');
    const s = await utils;
    expect(s.getByText('متبقي 18 رسالة')).toBeTruthy();
    await fireEvent.press(s.getByTestId('send-option-both'));
    await fireEvent.press(s.getByTestId('send-options-submit'));
    expect(onSend).toHaveBeenCalledWith({ email: true, sms: true });
  });

  it('turns SMS off with none left, and email off without an email', async () => {
    mockAllowance.data = { total: 30, used: 30, remaining: 0, available: true, periodEndsAt: null };
    const { utils, onSend } = setup('99887766', null);
    const s = await utils;
    expect(s.getByText('لا يوجد رصيد رسائل في باقتك الحالية')).toBeTruthy();
    expect(s.getByTestId('send-option-sms')).toBeDisabled();
    expect(s.getByTestId('send-option-email')).toBeDisabled();
    // «إنشاء فقط»: nothing is sent
    await fireEvent.press(s.getByTestId('send-options-submit'));
    expect(onSend).toHaveBeenCalledWith({ email: undefined, sms: undefined });
  });
});
