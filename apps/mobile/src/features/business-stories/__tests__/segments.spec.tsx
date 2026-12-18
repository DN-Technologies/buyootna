import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';

import type { SegmentCondition } from '@/shared/api/segments.service';
import { showAlert } from '@/shared/utils/alert';

import { audienceBody, audienceLabel } from '../audience/audience';
import { conditionOf } from '../segments/ConditionSheet';
import { describeCondition } from '../segments/describe';
import SegmentEditorScreen from '../segments/SegmentEditorScreen';
import SegmentsScreen from '../segments/SegmentsScreen';
import { SEGMENTS_TEXT } from '../segments/strings';

// Business Stories A2 «شرائح ذكية»

jest.mock('@gorhom/bottom-sheet', () => {
  const { ScrollView, TextInput, View: V } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <V>{props.children}</V>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetView: ({ children }: { children: React.ReactNode }) => <V>{children}</V>,
    BottomSheetScrollView: ScrollView,
    BottomSheetTextInput: TextInput,
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View: V } = require('react-native');
  return {
    SafeAreaView: V,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('expo-image', () => {
  const { View: V } = require('react-native');
  return { Image: V };
});
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/store/useAuthStore', () => ({
  useAuthStore: (pick: (s: unknown) => unknown) => pick({ activeIdentity: { id: 'me', type: 'OFFICE' } }),
}));
const mockRouter = { push: jest.fn(), replace: jest.fn(), back: jest.fn() };
let mockParams: Record<string, string> = {};
jest.mock('expo-router', () => ({
  useRouter: () => mockRouter,
  useLocalSearchParams: () => mockParams,
}));
jest.mock('@/features/company-clients/lists/useClientLists', () => ({
  useClientLists: () => ({ lists: [{ id: 'l1', name: 'VIP' }], isLoading: false }),
}));
const mockApi = {
  list: jest.fn(),
  get: jest.fn(),
  count: jest.fn(),
  create: jest.fn(),
  update: jest.fn(),
  remove: jest.fn(),
};
jest.mock('@/shared/api/segments.service', () => ({
  segmentsService: new Proxy(
    {},
    { get: (_, k: string) => (...a: unknown[]) => (mockApi as any)[k](...a) },
  ),
}));

function wrapper({ children }: { children: ReactNode }) {
  const client = new QueryClient({
    defaultOptions: { queries: { retry: false }, mutations: { retry: false } },
  });
  return <QueryClientProvider client={client}>{children}</QueryClientProvider>;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockParams = {};
});

describe('describeCondition', () => {
  const name = (id: string) => (id === 'l1' ? 'VIP' : undefined);
  it.each<[SegmentCondition, string]>([
    [{ field: 'intent', value: 'SALE' }, 'يريد الشراء'],
    [{ field: 'category', values: ['APARTMENT', 'VILLA'] }, 'نوع العقار: شقة، فيلا'],
    [{ field: 'governorate', values: ['hawally'] }, 'في: حولي'],
    [{ field: 'budget', min: 200000, max: 350000 }, 'الميزانية 200,000 – 350,000 د.ك'],
    [{ field: 'budget', min: null, max: 500 }, 'الميزانية حتى 500 د.ك'],
    [{ field: 'rooms', min: 3, max: null }, 'الغرف 3 أو أكثر'],
    [{ field: 'status', values: ['FEATURED'] }, 'الحالة: مميز'],
    [{ field: 'list', listIds: ['l1', 'gone'] }, 'في قائمة: VIP، قائمة محذوفة'],
    [{ field: 'engaged', days: 30 }, 'تفاعل مع قصصك آخر 30 يوماً'],
    [{ field: 'leadStatus', values: ['QUALIFIED'] }, 'مرحلة الاهتمام: مؤهل'],
  ])('%j', (c, text) => {
    expect(describeCondition(c, name)).toBe(text);
  });
});

describe('conditionOf', () => {
  it('a range needs one end, the right way round', () => {
    expect(conditionOf('budget', { values: [], min: '', max: '' })).toBeNull();
    expect(conditionOf('budget', { values: [], min: '9', max: '1' })).toBeNull();
    expect(conditionOf('rooms', { values: [], min: '3', max: '' })).toEqual({
      field: 'rooms',
      min: 3,
      max: null,
    });
  });
  it('choices need one', () => {
    expect(conditionOf('category', { values: [], min: '', max: '' })).toBeNull();
    expect(conditionOf('engaged', { values: ['7'], min: '', max: '' })).toEqual({
      field: 'engaged',
      days: 7,
    });
  });
});

describe('the audience with segments', () => {
  it('sends segments only when chosen', () => {
    expect(audienceBody({ mode: 'SELECTED', listIds: [], clientIds: ['c1'] })).toEqual({
      audience: { mode: 'SELECTED', clientIds: ['c1'], listIds: [] },
    });
    expect(audienceBody({ mode: 'SELECTED', segmentIds: ['s1'] })).toEqual({
      audience: { mode: 'SELECTED', clientIds: [], listIds: [], segmentIds: ['s1'] },
    });
  });
  it('names them on the chip', () => {
    expect(audienceLabel({ mode: 'SELECTED', segmentIds: ['s1'], clientIds: ['c1'] })).toBe(
      'شريحة واحدة وعميل واحد',
    );
  });
});

describe('SegmentEditorScreen', () => {
  it('builds a segment from conditions, counts it, and saves it', async () => {
    mockParams = { id: 'new' };
    mockApi.count.mockResolvedValue({ count: 4, outsideApp: 1 });
    mockApi.create.mockResolvedValue({ id: 's1' });
    await render(<SegmentEditorScreen />, { wrapper });
    await fireEvent.changeText(screen.getByTestId('segment-name'), 'مشترون');
    await fireEvent.press(screen.getByTestId('segment-add-condition'));
    await fireEvent.press(screen.getByTestId('cond-field-intent'));
    await fireEvent.press(screen.getByTestId('cond-intent-SALE'));
    await fireEvent.press(screen.getByTestId('cond-apply'));
    expect(screen.getByText('يريد الشراء')).toBeTruthy();
    await waitFor(() => expect(screen.getByText(SEGMENTS_TEXT.count(4))).toBeTruthy(), {
      timeout: 2000,
    });
    expect(mockApi.count).toHaveBeenCalledWith({
      op: 'ALL',
      conditions: [{ field: 'intent', value: 'SALE' }],
    });
    expect(screen.getByText(SEGMENTS_TEXT.outsideApp(1))).toBeTruthy();
    await fireEvent.press(screen.getByTestId('segment-op-ANY'));
    await fireEvent.press(screen.getByTestId('segment-save'));
    await waitFor(() =>
      expect(mockApi.create).toHaveBeenCalledWith('مشترون', {
        op: 'ANY',
        conditions: [{ field: 'intent', value: 'SALE' }],
      }),
    );
    await waitFor(() => expect(mockRouter.back).toHaveBeenCalled());
  });

  it('warns when nobody matches, and needs a name', async () => {
    mockParams = { id: 'new' };
    mockApi.count.mockResolvedValue({ count: 0, outsideApp: 0 });
    await render(<SegmentEditorScreen />, { wrapper });
    await fireEvent.press(screen.getByTestId('segment-add-condition'));
    await fireEvent.press(screen.getByTestId('cond-field-rooms'));
    await fireEvent.changeText(screen.getByTestId('cond-min'), '٣');
    await fireEvent.press(screen.getByTestId('cond-apply'));
    expect(screen.getByText('الغرف 3 أو أكثر')).toBeTruthy();
    expect(await screen.findByTestId('segment-zero', {}, { timeout: 2000 })).toBeTruthy();
    await fireEvent.press(screen.getByTestId('segment-save'));
    expect(showAlert).toHaveBeenCalledWith('تنبيه', SEGMENTS_TEXT.nameRequired);
    expect(mockApi.create).not.toHaveBeenCalled();
  });

  it('opens a saved one, removes a condition, and updates it', async () => {
    mockParams = { id: 's1' };
    mockApi.get.mockResolvedValue({
      id: 's1',
      name: 'VIP مستأجرون',
      count: 2,
      updatedAt: '2026-12-18T10:00:00Z',
      rules: {
        op: 'ALL',
        conditions: [
          { field: 'intent', value: 'RENT' },
          { field: 'list', listIds: ['l1'] },
        ],
      },
    });
    mockApi.count.mockResolvedValue({ count: 2, outsideApp: 0 });
    mockApi.update.mockResolvedValue({ id: 's1' });
    await render(<SegmentEditorScreen />, { wrapper });
    expect(await screen.findByText('في قائمة: VIP')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('segment-condition-remove-1'));
    await fireEvent.press(screen.getByTestId('segment-save'));
    await waitFor(() =>
      expect(mockApi.update).toHaveBeenCalledWith('s1', {
        name: 'VIP مستأجرون',
        rules: { op: 'ALL', conditions: [{ field: 'intent', value: 'RENT' }] },
      }),
    );
  });
});

describe('SegmentsScreen', () => {
  it('lists each with what it means and who it reaches', async () => {
    mockApi.list.mockResolvedValue([
      {
        id: 's1',
        name: 'مشترون',
        count: 3,
        updatedAt: '2026-12-18T10:00:00Z',
        rules: {
          op: 'ALL',
          conditions: [
            { field: 'intent', value: 'SALE' },
            { field: 'governorate', values: ['farwaniya'] },
          ],
        },
      },
    ]);
    await render(<SegmentsScreen />, { wrapper });
    expect(await screen.findByText('يريد الشراء · في: الفروانية')).toBeTruthy();
    expect(screen.getByText('3 عملاء')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('segment-s1'));
    expect(mockRouter.push).toHaveBeenCalledWith('/segment/s1');
    await fireEvent.press(screen.getByTestId('segments-create'));
    expect(mockRouter.push).toHaveBeenCalledWith('/segment/new');
  });
});
