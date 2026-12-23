/* eslint-disable @typescript-eslint/no-require-imports */
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { fireEvent, render, screen, waitFor } from '@testing-library/react-native';
import type { ReactNode } from 'react';
import { createRef } from 'react';

import type { BuiltInTemplate } from '@/shared/api/templates.service';
import { showAlert } from '@/shared/utils/alert';

import TemplateOverlay from '../templates/TemplateOverlay';
import { overlayFrom } from '../templates/templates';
import TemplateSheet from '../templates/TemplateSheet';

// Business Stories F4 «قالب»
jest.mock('@gorhom/bottom-sheet', () => {
  const { View: V } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, ref: any) => {
    React.useImperativeHandle(ref, () => ({ present: jest.fn(), dismiss: jest.fn() }));
    return <V>{props.children}</V>;
  });
  BottomSheetModal.displayName = 'BottomSheetModal';
  return { __esModule: true, BottomSheetModal, BottomSheetBackdrop: () => null, BottomSheetView: V, BottomSheetScrollView: V, BottomSheetTextInput: require('react-native').TextInput };
});
jest.mock('react-native-safe-area-context', () => ({ useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }) }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));

const builtIn: BuiltInTemplate[] = [
  {
    key: 'apartment-sale',
    name: { ar: 'شقة للبيع', en: 'Apartment for sale' },
    tag: { ar: 'للبيع', en: 'For sale' },
    title: { ar: 'شقة في {{location}}', en: 'Apartment in {{location}}' },
    style: 'navy',
    needsListing: true,
    showPrice: true,
  },
  {
    key: 'special-offer',
    name: { ar: 'عرض خاص', en: 'Special offer' },
    tag: { ar: 'عرض خاص', en: 'Special offer' },
    title: { ar: 'عرض لفترة محدودة', en: 'For a limited time' },
    style: 'red',
    needsListing: false,
    showPrice: false,
  },
];
const mockTemplates = { list: jest.fn(), save: jest.fn(), remove: jest.fn() };
jest.mock('@/shared/api/templates.service', () => ({
  get templatesService() {
    return mockTemplates;
  },
}));

async function wrap(ui: ReactNode) {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  await render(<QueryClientProvider client={qc}>{ui}</QueryClientProvider>);
}

beforeEach(() => {
  jest.clearAllMocks();
  mockTemplates.list.mockResolvedValue({ builtIn, mine: [] });
  mockTemplates.save.mockResolvedValue({ id: 't1' });
});

describe('overlayFrom', () => {
  it("fills the title from the listing; a missing detail drops out cleanly", () => {
    expect(overlayFrom(builtIn[0], { type: 'شقة', location: 'السالمية', area: 120 })).toEqual({
      template: 'apartment-sale',
      title: 'شقة في السالمية',
      tag: 'للبيع',
      style: 'navy',
      showPrice: true,
    });
    expect(overlayFrom(builtIn[0], null).title).toBe('شقة');
  });
});

describe('TemplateOverlay', () => {
  it('tag, title and the live price when the template shows it', async () => {
    await render(<TemplateOverlay overlay={overlayFrom(builtIn[0], { location: 'حولي' })} price={85000} />);
    expect(screen.getByText('للبيع')).toBeTruthy();
    expect(screen.getByText('شقة في حولي')).toBeTruthy();
    expect(screen.getByTestId('story-template-price')).toBeTruthy();
  });

  it('no price without one, or when the template hides it', async () => {
    await render(<TemplateOverlay overlay={overlayFrom(builtIn[1], null)} price={85000} />);
    expect(screen.queryByTestId('story-template-price')).toBeNull();
  });
});

describe('TemplateSheet', () => {
  it('a template needing a listing asks for one first', async () => {
    const onChange = jest.fn();
    await wrap(<TemplateSheet ref={createRef()} value={null} onChange={onChange} listing={null} />);
    await fireEvent.press(await screen.findByTestId('template-apartment-sale'));
    expect(showAlert).toHaveBeenCalledWith('اربط إعلاناً أولاً', expect.any(String));
    expect(screen.queryByTestId('template-title')).toBeNull();
  });

  it('pick, edit the title, use it', async () => {
    const onChange = jest.fn();
    await wrap(
      <TemplateSheet ref={createRef()} value={null} onChange={onChange} listing={{ type: 'شقة', location: 'السالمية', area: 100 }} />,
    );
    await fireEvent.press(await screen.findByTestId('template-apartment-sale'));
    await fireEvent.changeText(screen.getByTestId('template-title'), ' شقة بإطلالة بحرية ');
    await fireEvent.press(screen.getByTestId('template-done'));
    expect(onChange).toHaveBeenCalledWith({
      template: 'apartment-sale',
      title: 'شقة بإطلالة بحرية',
      tag: 'للبيع',
      style: 'navy',
      showPrice: true,
    });
  });

  it('«حفظ كقالب» saves it as one of «قوالبي»', async () => {
    await wrap(<TemplateSheet ref={createRef()} value={null} onChange={jest.fn()} listing={null} />);
    await fireEvent.press(await screen.findByTestId('template-special-offer'));
    await fireEvent.changeText(screen.getByTestId('template-save-name'), 'عروض الصيف');
    await fireEvent.press(screen.getByTestId('template-save'));
    await waitFor(() =>
      expect(mockTemplates.save).toHaveBeenCalledWith('عروض الصيف', expect.objectContaining({ template: 'custom', title: 'عرض لفترة محدودة' })),
    );
  });
});
