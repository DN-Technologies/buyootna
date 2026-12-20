// Business Stories D2 «عملاء مطابقون»
import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import type { ClientMatch, ListingMatches } from '@/shared/api/listingMatches.service';

import MatchesSheet from '../matching/MatchesSheet';
import { matchedClients } from '../matching/strings';

jest.mock('@gorhom/bottom-sheet');
jest.mock('react-native-safe-area-context', () => {
  const { View } = require('react-native');
  return {
    SafeAreaView: View,
    useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
  };
});

const match = (clientId: string, over: Partial<ClientMatch> = {}): ClientMatch => ({
  clientId,
  name: `عميل ${clientId}`,
  avatarUrl: null,
  source: 'recorded',
  criteria: [
    { key: 'price', met: true },
    { key: 'location', met: true },
    { key: 'beds', met: false },
  ],
  matched: 2,
  stated: 3,
  ...over,
});
const found = (over: Partial<ListingMatches> = {}): ListingMatches => ({
  total: 2,
  outsideApp: 0,
  matches: [match('a'), match('b', { source: 'shared' })],
  ...over,
});
const show = async (over: { found?: ListingMatches; picked?: string[] } = {}) => {
  const onDone = jest.fn();
  const props = { ref: createRef<never>(), onDone };
  await render(<MatchesSheet {...props} found={found()} picked={undefined} {...over} />);
  return { onDone, props };
};

it('counts clients in Arabic', () => {
  expect([1, 2, 5, 12, 100, 103, 111].map(matchedClients)).toEqual([
    'عميل مطابق',
    'عميلان مطابقان',
    '5 عملاء مطابقين',
    '12 عميلاً مطابقاً',
    '100 عميل مطابق',
    '103 عملاء مطابقين',
    '111 عميلاً مطابقاً',
  ]);
});

describe('MatchesSheet', () => {
  it('every client shows the score, the source and each criterion, met or not', async () => {
    await show();
    expect(screen.getByText('2 من 3 شروط · من تفضيلات سجلتها')).toBeTruthy();
    expect(screen.getByText('2 من 3 شروط · شاركها العميل')).toBeTruthy();
    expect(screen.getAllByLabelText('الميزانية: متوفر')).toHaveLength(2);
    expect(screen.getAllByLabelText('الغرف: غير متوفر')).toHaveLength(2);
  });

  it('nobody is picked to start with; only the picked ones are added', async () => {
    const { onDone } = await show();
    expect(screen.getByTestId('matches-done').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(screen.getByTestId('match-b'));
    await fireEvent.press(screen.getByTestId('matches-done'));
    expect(onDone).toHaveBeenCalledWith(['b']);
  });

  it('«تحديد الكل», then taking them all off removes them from the audience', async () => {
    const { onDone } = await show({ picked: ['a'] });
    await fireEvent.press(screen.getByTestId('matches-select-all'));
    expect(screen.getByText('إضافة إلى الجمهور (2)')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('matches-select-all'));
    await fireEvent.press(screen.getByText('إزالة من الجمهور'));
    expect(onDone).toHaveBeenCalledWith([]);
  });

  it('one who stopped sharing meanwhile is not sent', async () => {
    const { onDone } = await show({
      picked: ['a', 'gone'],
      found: found({ total: 1, matches: [match('a')] }),
    });
    await fireEvent.press(screen.getByTestId('matches-done'));
    expect(onDone).toHaveBeenCalledWith(['a']);
  });

  it('says when only the best are listed, and who is outside the app', async () => {
    await show({ found: found({ total: 350, outsideApp: 3 }) });
    expect(screen.getByTestId('matches-count')).toHaveTextContent('أفضل 2 من 350');
    expect(screen.getByTestId('matches-outside')).toHaveTextContent(/3 من عملائك خارج التطبيق/);
  });
});
