import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { fireEvent, render } from '@testing-library/react-native';
import { createRef } from 'react';

import AddItemSheet from '../AddItemSheet';
import DiscountSheet from '../DiscountSheet';
import InvoiceGeneralDataStep from '../InvoiceGeneralDataStep';
import InvoiceItemsStep from '../InvoiceItemsStep';
import InvoiceProgressBar from '../InvoiceProgressBar';
import InvoiceReceipt from '../InvoiceReceipt';

jest.mock('@gorhom/bottom-sheet', () => {
  const { TextInput, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ dismiss: jest.fn() }));
    return <View>{props.children}</View>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => (
      <View>{children}</View>
    ),
    BottomSheetTextInput: (props: any) => <TextInput {...props} />,
  };
});

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

jest.mock('@react-native-community/datetimepicker', () => 'DateTimePicker');

jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

// «العميل»'s dropdown reads the company's clients
jest.mock('@/features/company-clients/hooks/useCompanyClients', () => ({
  useClientCandidates: () => ({
    isLoading: false,
    candidates: [
      {
        clientId: 'cl-1',
        identityId: 'p-1',
        name: 'محمد خالد',
        internalName: null,
        avatarUrl: null,
        phone: null,
        email: null,
        isExternal: false,
        inList: true,
        hasRequest: true,
        requestsCount: 3,
        invoicesCount: 2,
        lastDealtAt: '2026-11-20T10:00:00Z',
        lastInvoiceAt: '2026-11-20T10:00:00Z',
      },
      {
        clientId: null,
        identityId: 'p-2',
        name: 'سالم',
        internalName: null,
        avatarUrl: null,
        phone: null,
        email: null,
        isExternal: false,
        inList: false,
        hasRequest: true,
        requestsCount: 1,
        invoicesCount: 0,
        lastDealtAt: null,
        lastInvoiceAt: null,
      },
    ],
  }),
}));

const ITEMS = [
  { name: 'دهانات', price: 200, qty: 2 },
  { name: 'ارضيات', price: 900, qty: 1 },
];

describe('InvoiceProgressBar', () => {
  it('reads "خطوة 2/1" then "خطوة 2/2" and fills the bar on the last step', async () => {
    const first = await render(<InvoiceProgressBar step={1} />);
    expect(first.getByText('خطوة 2/1')).toBeTruthy();
    expect(first.getByTestId('invoice-progress-fill').props.style.width).not.toBe(
      '100%',
    );

    const second = await render(<InvoiceProgressBar step={2} />);
    expect(second.getByText('خطوة 2/2')).toBeTruthy();
    expect(second.getByTestId('invoice-progress-fill').props.style.width).toBe(
      '100%',
    );
  });
});

describe('InvoiceGeneralDataStep', () => {
  let dueDate: Date | null = null;
  type Client = Parameters<typeof InvoiceGeneralDataStep>[0]['client'];
  const setup = (client: Client = null, contactError: string | null = null) => {
    const handlers = {
      onChangeProject: jest.fn(),
      onChangeClientLocation: jest.fn(),
      onChangeDueDate: jest.fn(),
      onPickCandidate: jest.fn(),
      onAddCandidate: jest.fn(),
      onOpenExternal: jest.fn(),
      onChangeContact: jest.fn(),
      onChangeBilledName: jest.fn(),
      onChangeRequest: jest.fn(),
    };
    const utils = render(
      <InvoiceGeneralDataStep
        client={client}
        addingId={null}
        contact=""
        contactError={contactError}
        billedName={client?.name ?? ''}
        linkable={client?.kind === 'list' || client?.kind === 'user'}
        linkedRequest={null}
        invoiceNo="INV-2026-000245"
        title=""
        onChangeTitle={jest.fn()}
        warrantyMonths=""
        onChangeWarrantyMonths={jest.fn()}
        issueDate={new Date('2027-04-15T09:00:00Z')}
        onChangeIssueDate={jest.fn()}
        project=""
        clientLocation=""
        dueDate={dueDate}
        {...handlers}
      />,
    );
    return { utils, ...handlers };
  };

  // The invoice design (BUYOOTNA IVC1): optional المشروع, موقع العميل, تاريخ الاستحقاق
  it('takes a project and the client location', async () => {
    const { utils, onChangeProject, onChangeClientLocation } = setup();
    const screen = await utils;
    await fireEvent.changeText(screen.getByTestId('invoice-project'), 'فيلا سكنية خاصة');
    await fireEvent.changeText(screen.getByTestId('invoice-client-location'), 'السالمية، الكويت');
    expect(onChangeProject).toHaveBeenCalledWith('فيلا سكنية خاصة');
    expect(onChangeClientLocation).toHaveBeenCalledWith('السالمية، الكويت');
  });

  it('asks for a due date until one is picked, which can be removed', async () => {
    const empty = await setup().utils;
    expect(empty.getByText('اختر تاريخ الاستحقاق')).toBeTruthy();
    expect(empty.queryByTestId('invoice-due-date-clear')).toBeNull();

    dueDate = new Date('2027-04-22T09:00:00Z');
    const { utils, onChangeDueDate } = setup();
    const picked = await utils;
    expect(picked.queryByText('اختر تاريخ الاستحقاق')).toBeNull();
    await fireEvent.press(picked.getByTestId('invoice-due-date-clear'));
    expect(onChangeDueDate).toHaveBeenCalledWith(null);
    dueDate = null;
  });

  it('shows the fields of بيانات عامة (Figma 10981-186338)', async () => {
    const { getByText, getByPlaceholderText, getByDisplayValue } = await setup().utils;

    expect(getByText('بيانات عامة')).toBeTruthy();
    expect(getByPlaceholderText('اختر العميل')).toBeTruthy();
    expect(getByPlaceholderText('الاسم في الفاتورة')).toBeTruthy();
    expect(getByDisplayValue('INV-2026-000245')).toBeTruthy();
    expect(getByPlaceholderText('اكتب عنوان للفاتورة حسب ما تم عمله')).toBeTruthy();
    expect(getByPlaceholderText('اكتب فترة بالشهور')).toBeTruthy();
    expect(getByText(/^تاريخ الاصدار/)).toBeTruthy();
  });

  // Frames 11059-14230 / 11057-13426: the list drops down; «+» adds
  it('drops down the clients with their badges, «+» and «اضافة عميل خارجي»', async () => {
    const { utils, onPickCandidate, onAddCandidate, onOpenExternal } = setup();
    const s = await utils;
    expect(s.queryByTestId('invoice-client-dropdown')).toBeNull();
    await fireEvent(s.getByTestId('invoice-client-field'), 'focus');
    expect(s.getByText('قائمة العملاء')).toBeTruthy();
    expect(s.getByText('طلب خدمة')).toBeTruthy();
    expect(s.getByText('2 فواتير · 3 طلبات')).toBeTruthy();

    await fireEvent.press(s.getByTestId('candidate-add-p-2'));
    expect(onAddCandidate).toHaveBeenCalledWith(expect.objectContaining({ identityId: 'p-2' }));
    // Already in the list: its «+» is off
    expect(s.getByTestId('candidate-add-cl-1')).toBeDisabled();

    await fireEvent.press(s.getByTestId('candidate-cl-1'));
    expect(onPickCandidate).toHaveBeenCalledWith(expect.objectContaining({ clientId: 'cl-1' }));
    expect(s.queryByTestId('invoice-client-dropdown')).toBeNull();

    await fireEvent(s.getByTestId('invoice-client-field'), 'focus');
    await fireEvent.press(s.getByTestId('candidate-external'));
    expect(onOpenExternal).toHaveBeenCalled();
  });

  // Frame 11057-13559: «الفاتورة إلى» and «طلب الخدمة المرتبط»
  it('shows who it is for and the linked request, with «تغيير»', async () => {
    const { utils, onChangeRequest } = setup({
      kind: 'list',
      clientId: 'cl-1',
      identityId: 'p-1',
      name: 'محمد خالد',
      avatarUrl: null,
      isExternal: false,
      phone: null,
      email: null,
      lastInvoiceAt: '2026-11-20T10:00:00Z',
    });
    const s = await utils;
    expect(s.getByText('الفاتورة إلى')).toBeTruthy();
    expect(s.getByText('آخر فاتورة: 20 نوفمبر 2026')).toBeTruthy();
    expect(s.getByText('بدون ربط بطلب خدمة')).toBeTruthy();
    await fireEvent.press(s.getByTestId('invoice-request-change'));
    expect(onChangeRequest).toHaveBeenCalled();
  });

  // Frame 11064-14357: an outside client's contact, no request to link
  it('asks an outside client for a phone or email', async () => {
    const s = await setup(
      { kind: 'external', name: 'ابراهيم', email: 'ib@example.com', saveToClients: false },
      'رقم الهاتف غير صحيح',
    ).utils;
    expect(s.getByTestId('invoice-client-contact')).toBeTruthy();
    expect(s.getByText('عميل خارجي')).toBeTruthy();
    expect(s.getByText('رقم الهاتف غير صحيح')).toBeTruthy();
    expect(s.queryByText('طلب الخدمة المرتبط')).toBeNull();
  });
});

describe('InvoiceItemsStep', () => {
  const setup = () => {
    const handlers = {
      onRemoveItem: jest.fn(),
      onOpenAddItemSheet: jest.fn(),
      onOpenDiscountSheet: jest.fn(),
    };
    const utils = render(
      <InvoiceItemsStep
        items={ITEMS}
        subtotal={1300}
        appliedDiscount={0}
        total={1300}
        {...handlers}
      />,
    );
    return { utils, handlers };
  };

  // QA: rows looked shifted (names and numbers aligned by their own
  // language, and long names cut)
  it('reads every name from the right and wraps a long one to two lines', async () => {
    const { getByTestId } = await setup().utils;
    const name = getByTestId('invoice-item-name-0');
    expect(name).toHaveStyle({ textAlign: 'left', writingDirection: 'rtl' });
    expect(name.props.numberOfLines).toBe(2);
    expect(getByTestId('invoice-items-head')).toBeTruthy();
  });

  // Owner: the headings sat off their columns; every column now has the
  // same plain size in the header and in each row, starting from the right
  it('sizes the header columns exactly like the rows', async () => {
    const { getByText, getAllByText, getByTestId } = await setup().utils;
    // 'left' is the start (right) in the app's forced RTL
    expect(getByText('البند')).toHaveStyle({ flex: 1.6, textAlign: 'left' });
    expect(getByTestId('invoice-item-name-0')).toHaveStyle({ flex: 1.6, textAlign: 'left' });
    for (const header of ['السعر', 'الكمية', 'الاجمالي']) {
      // «الاجمالي» is also in the totals below: the header's comes first
      expect(getAllByText(header)[0]).toHaveStyle({ flex: 1, textAlign: 'center' });
    }
    expect(getByText('200')).toHaveStyle({ flex: 1, textAlign: 'center' });
    expect(getByTestId('invoice-items-head-action')).toHaveStyle({ width: 34 });
  });

  it('lists the items and the totals', async () => {
    const { getByText, getByTestId } = await setup().utils;

    for (const header of ['البند', 'السعر', 'الكمية', 'اجراء']) {
      expect(getByText(header)).toBeTruthy();
    }
    expect(getByText('دهانات')).toBeTruthy();
    expect(getByText('ارضيات')).toBeTruthy();
    expect(getByTestId('invoice-subtotal').props.children.join('')).toBe(
      '1,300 د.ك',
    );
    expect(getByTestId('invoice-total').props.children.join('')).toBe(
      '1,300 د.ك',
    );
    expect(getByText('الاجمالي النهائي')).toBeTruthy();
  });

  it('removes a row, opens the add-item sheet and the discount sheet', async () => {
    const { utils, handlers } = setup();
    const { getByTestId } = await utils;

    await fireEvent.press(getByTestId('invoice-item-remove-1'));
    expect(handlers.onRemoveItem).toHaveBeenCalledWith(1);
    await fireEvent.press(getByTestId('invoice-add-item'));
    expect(handlers.onOpenAddItemSheet).toHaveBeenCalled();
    await fireEvent.press(getByTestId('invoice-discount'));
    expect(handlers.onOpenDiscountSheet).toHaveBeenCalled();
  });
});

describe('AddItemSheet', () => {
  it('works out the total from price and quantity and adds the item', async () => {
    const onAdd = jest.fn();
    const { getByTestId, getByText } = await render(
      <AddItemSheet ref={createRef<BottomSheetModal>()} onAdd={onAdd} />,
    );

    expect(getByText('اضافة بند')).toBeTruthy();
    expect(getByText('السعر الاجمالي للبند')).toBeTruthy();

    await fireEvent.changeText(getByTestId('invoice-item-name'), 'دهانات');
    await fireEvent.changeText(getByTestId('invoice-item-price'), '200');
    await fireEvent.press(getByTestId('invoice-item-qty-plus'));
    expect(getByTestId('invoice-item-qty').props.children).toBe(2);
    expect(getByTestId('invoice-item-total').props.children).toBe('400 د.ك');

    await fireEvent.press(getByTestId('invoice-item-qty-minus'));
    await fireEvent.press(getByTestId('invoice-item-qty-minus'));
    expect(getByTestId('invoice-item-qty').props.children).toBe(1);

    await fireEvent.press(getByTestId('invoice-item-submit'));
    expect(onAdd).toHaveBeenCalledWith({ name: 'دهانات', price: 200, qty: 1 });
  });
});

describe('AddItemSheet on an Arabic keyboard', () => {
  it('keeps the price and name in English digits', async () => {
    const onAdd = jest.fn();
    const { getByTestId } = await render(
      <AddItemSheet ref={createRef<BottomSheetModal>()} onAdd={onAdd} />,
    );
    await fireEvent.changeText(getByTestId('invoice-item-name'), 'بند ٢');
    await fireEvent.changeText(getByTestId('invoice-item-price'), '١٥٠٠');
    await fireEvent.press(getByTestId('invoice-item-submit'));
    expect(onAdd).toHaveBeenCalledWith({ name: 'بند 2', price: 1500, qty: 1 });
  });
});

describe('DiscountSheet', () => {
  it('applies the typed discount', async () => {
    const onApply = jest.fn();
    const { getByTestId, getByText } = await render(
      <DiscountSheet ref={createRef<BottomSheetModal>()} onApply={onApply} />,
    );

    expect(getByText('اضافة خصم')).toBeTruthy();
    await fireEvent.changeText(getByTestId('invoice-discount-input'), '50');
    await fireEvent.press(getByTestId('invoice-discount-submit'));
    expect(onApply).toHaveBeenCalledWith(50);
  });
});

describe('InvoiceReceipt', () => {
  const receipt = (warrantyMonths?: string) => (
    <InvoiceReceipt
      invoiceNo="INV-2026-000245"
      clientName="محمد علي سالم"
      title="ادوات للتشطيب"
      issueDate={new Date('2026-07-05T06:30:00Z')}
      items={ITEMS}
      appliedDiscount={0}
      total={1300}
      companyName="دار العقار الحديث"
      companySpecialty="للمقاولات والتشطيبات"
      warrantyMonths={warrantyMonths}
    />
  );

  it('shows the company, the invoice lines and the total', async () => {
    const { getByText, queryByText } = await render(receipt());

    expect(getByText('دار العقار الحديث')).toBeTruthy();
    expect(getByText('للمقاولات والتشطيبات')).toBeTruthy();
    expect(getByText('INV-2026-000245')).toBeTruthy();
    expect(getByText('محمد علي سالم')).toBeTruthy();
    expect(getByText('ادوات للتشطيب')).toBeTruthy();
    expect(getByText('400 د.ك')).toBeTruthy();
    expect(getByText('1,300 د.ك')).toBeTruthy();
    expect(getByText('شكرا لتعاملكم معنا')).toBeTruthy();
    expect(queryByText('كفالة الخدمة (ضمان)')).toBeNull();
  });

  it('adds the warranty line when the invoice has one', async () => {
    const { getByText } = await render(receipt('3'));

    expect(getByText('كفالة الخدمة (ضمان)')).toBeTruthy();
    expect(getByText('3 شهور')).toBeTruthy();
  });
});
