import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import StoryFooter from '@/features/stories/components/StoryFooter';
import type { StoryPropertyLink, ViewerStory } from '@/features/stories/types';
import { showAlert } from '@/shared/utils/alert';

import { DETAILS_TEXT } from '../details/strings';
import { annualRentOf, parseRent, readyInvestment, yieldPctOf } from '../investment/investment';
import InvestmentEditorSheet from '../investment/InvestmentEditorSheet';
import { INVESTMENT_TEXT } from '../investment/strings';

// Business Stories B8 «فرصة استثمارية»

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
    BottomSheetTextInput: TextInput,
  };
});
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'business-stories',
}));

type Button = { text: string; onPress?: () => void };

beforeEach(() => jest.clearAllMocks());

describe('the figures', () => {
  it('a monthly rent counts twelve times; the yield is never rounded up', () => {
    expect(annualRentOf({ rent: 500, period: 'MONTHLY' })).toBe(6000);
    expect(annualRentOf({ rent: 6000, period: 'YEARLY' })).toBe(6000);
    expect(yieldPctOf(6000, 85000)).toBe(7);
    expect(yieldPctOf(9999, 85000)).toBe(11.7);
    expect(yieldPctOf(7, 100)).toBe(7);
    expect(yieldPctOf(6000, null)).toBeNull();
    expect(yieldPctOf(6000, 0)).toBeNull();
  });

  it('reads Arabic digits and commas; refuses zero, words and too many decimals', () => {
    expect(parseRent('١٥٠٠')).toBe(1500);
    expect(parseRent('1,500')).toBe(1500);
    expect(parseRent('0')).toBeNull();
    expect(parseRent('abc')).toBeNull();
    expect(parseRent('1.2345')).toBeNull();
    expect(readyInvestment('10000000', 'MONTHLY')).toBeNull();
    expect(readyInvestment('500', 'MONTHLY')).toEqual({ rent: 500, period: 'MONTHLY' });
  });
});

describe('InvestmentEditorSheet', () => {
  const open = async (props: Partial<React.ComponentProps<typeof InvestmentEditorSheet>> = {}) => {
    const onChange = jest.fn();
    await render(
      <InvestmentEditorSheet
        ref={createRef()}
        value={null}
        onChange={onChange}
        price={100000}
        suggestedRent={null}
        {...props}
      />,
    );
    return onChange;
  };

  it('starts from the ad’s «مدخول العقار» as a monthly rent and previews the yield', async () => {
    const onChange = await open({ suggestedRent: 500 });
    expect(screen.getByTestId('investment-rent').props.value).toBe('500');
    expect(screen.getByText(INVESTMENT_TEXT.fromListing)).toBeTruthy();
    expect(screen.getByTestId('investment-preview-rent')).toHaveTextContent('6,000 د.ك');
    expect(screen.getByTestId('investment-preview-yield')).toHaveTextContent('6%');
    await fireEvent.press(screen.getByTestId('investment-save'));
    expect(onChange).toHaveBeenCalledWith({ rent: 500, period: 'MONTHLY' });
  });

  it('a yearly rent, typed in Arabic digits', async () => {
    const onChange = await open();
    expect(screen.getByTestId('investment-save').props.accessibilityState).toMatchObject({
      disabled: true,
    });
    await fireEvent.changeText(screen.getByTestId('investment-rent'), '٨٠٠٠');
    await fireEvent.press(screen.getByTestId('investment-period-YEARLY'));
    expect(screen.getByTestId('investment-preview-yield')).toHaveTextContent('8%');
    await fireEvent.press(screen.getByTestId('investment-save'));
    expect(onChange).toHaveBeenCalledWith({ rent: 8000, period: 'YEARLY' });
  });

  it('no price on the ad: says so, and shows the rent without a yield', async () => {
    await open({ price: null });
    expect(screen.getByTestId('investment-no-price')).toBeTruthy();
    await fireEvent.changeText(screen.getByTestId('investment-rent'), '500');
    expect(screen.getByTestId('investment-preview-rent')).toBeTruthy();
    expect(screen.queryByTestId('investment-preview-yield')).toBeNull();
  });

  it('above 30 %: asks first; only «الأرقام صحيحة» adds them', async () => {
    const onChange = await open();
    await fireEvent.changeText(screen.getByTestId('investment-rent'), '3000'); // 36 %
    await fireEvent.press(screen.getByTestId('investment-save'));
    expect(onChange).not.toHaveBeenCalled();
    const [title, body, buttons] = (showAlert as jest.Mock).mock.calls[0] as [string, string, Button[]];
    expect(title).toBe(INVESTMENT_TEXT.highYieldTitle);
    expect(body).toContain('36%');
    buttons.find((b) => b.text === INVESTMENT_TEXT.confirm)?.onPress?.();
    expect(onChange).toHaveBeenCalledWith({ rent: 3000, period: 'MONTHLY' });
  });

  it('figures already added can be removed', async () => {
    const onChange = await open({ value: { rent: 500, period: 'MONTHLY' } });
    await fireEvent.press(screen.getByTestId('investment-remove'));
    expect(onChange).toHaveBeenCalledWith(null);
  });
});

describe('on the story (viewer)', () => {
  const card = (over: Partial<StoryPropertyLink> = {}): StoryPropertyLink => ({
    id: 'p1',
    type: 'SALE',
    category: 'BUILDING',
    location: 'حولي',
    coverUrl: null,
    price: 85000,
    investment: { annualRent: 6000, yieldPct: 7, isEstimate: true },
    ...over,
  });
  const story = (property: StoryPropertyLink): ViewerStory => ({
    id: 's1',
    mediaType: 'IMAGE',
    mediaUrl: 'https://s3/x.jpg',
    posterUrl: null,
    urlExpiresAt: '2026-12-21T12:00:00.000Z',
    width: 1080,
    height: 1920,
    durationMs: null,
    caption: null,
    property,
    publishedAt: '2026-12-21T10:00:00.000Z',
    expiresAt: '2026-12-22T10:00:00.000Z',
    viewed: false,
  });
  const show = (property: StoryPropertyLink) =>
    render(
      <StoryFooter
        story={story(property)}
        onOpenProperty={jest.fn()}
        onReply={jest.fn()}
        replying={false}
        onRequestDetails={jest.fn()}
      />,
    );

  it('the rent and yield marked «تقديري», the disclaimer, and «اطلب معلومات»', async () => {
    await show(card());
    expect(screen.getByTestId('story-investment-rent')).toHaveTextContent('6,000 د.ك');
    expect(screen.getByTestId('story-investment-yield')).toHaveTextContent('7%');
    expect(screen.getAllByText(` · ${INVESTMENT_TEXT.estimate}`)).toHaveLength(2);
    expect(screen.getByTestId('story-investment-disclaimer')).toHaveTextContent(
      INVESTMENT_TEXT.disclaimer,
    );
    expect(screen.getByTestId('story-request-details')).toBeTruthy();
    expect(screen.getByText(INVESTMENT_TEXT.requestInfo)).toBeTruthy();
  });

  it('no price: the rent only, still with the disclaimer', async () => {
    await show(card({ price: null, investment: { annualRent: 6000, yieldPct: null, isEstimate: true } }));
    expect(screen.getByTestId('story-investment-rent')).toBeTruthy();
    expect(screen.queryByTestId('story-investment-yield')).toBeNull();
    expect(screen.getByTestId('story-investment-disclaimer')).toBeTruthy();
  });

  it('a story without figures keeps «اطلب تفاصيل»; a sold ad shows none', async () => {
    await show(card({ investment: undefined }));
    expect(screen.queryByTestId('story-investment')).toBeNull();
    expect(screen.getByText(DETAILS_TEXT.button)).toBeTruthy();
    screen.unmount();
    await show({ ...card(), closed: 'SOLD' });
    expect(screen.queryByTestId('story-investment')).toBeNull();
  });
});
