import { fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import StoryViewersSheet from '@/features/stories/components/StoryViewersSheet';

// Business Stories C1: «المهتمون» next to «المشاهدون» on the author's story

let mockFlag = true;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({ useFeatureFlag: () => mockFlag }));
jest.mock('@gorhom/bottom-sheet', () => {
  const { FlatList, View } = require('react-native');
  const React = require('react');
  const BottomSheetModal = React.forwardRef((props: any, _ref: any) => (
    <View>{props.children}</View>
  ));
  BottomSheetModal.displayName = 'BottomSheetModal';
  return {
    __esModule: true,
    BottomSheetModal,
    BottomSheetBackdrop: () => null,
    BottomSheetFlatList: FlatList,
  };
});
jest.mock('expo-image', () => {
  const { View } = jest.requireActual('react-native');
  return { Image: View };
});
jest.mock('@/features/stories/hooks/useStoriesQueries', () => ({
  useStoryViewers: () => ({
    viewers: [
      { identityId: 'v1', name: 'زائر', avatarUrl: null, isVerified: false, viewedAt: '2026-12-08T10:00:00Z', type: 'INDIVIDUAL' },
    ],
    total: 1,
    isLoading: false,
    hasNextPage: false,
    fetchNextPage: jest.fn(),
  }),
}));
jest.mock('@/features/business-stories/interest/useStoryInterest', () => ({
  useInterestedPeople: () => ({
    data: { total: 1, people: [{ identityId: 'p1', name: 'سارة', avatarUrl: null, at: '2026-12-08T11:00:00Z' }] },
    isLoading: false,
  }),
}));

describe('StoryViewersSheet tabs', () => {
  it('«المشاهدون · n» / «المهتمون · n»; the second lists who tapped «مهتم»', async () => {
    mockFlag = true;
    await render(<StoryViewersSheet ref={createRef()} storyId="s1" />);
    expect(screen.getByText('المشاهدون · 1')).toBeTruthy();
    expect(screen.getByText('زائر')).toBeTruthy();
    await fireEvent.press(screen.getByTestId('interested-tab'));
    expect(screen.getByText('المهتمون · 1')).toBeTruthy();
    expect(screen.getByText('سارة')).toBeTruthy();
    expect(screen.queryByText('زائر')).toBeNull();
  });

  it('flag off: today’s single title', async () => {
    mockFlag = false;
    await render(<StoryViewersSheet ref={createRef()} storyId="s1" />);
    expect(screen.getByTestId('viewers-title')).toBeTruthy();
    expect(screen.queryByTestId('interested-tab')).toBeNull();
  });
});
