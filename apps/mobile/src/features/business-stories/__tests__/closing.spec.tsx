// Business Stories B6 «تم البيع / تم التأجير»
import { act, fireEvent, render, screen } from '@testing-library/react-native';
import { createRef } from 'react';

import { storyListingsService } from '@/shared/api/storyListings.service';
import { showAlert } from '@/shared/utils/alert';

import CloseListingSheet, { type CloseListingHandle } from '../closing/CloseListingSheet';
import { CLOSING_TEXT } from '../closing/strings';

const mockPush = jest.fn();
jest.mock('expo-router', () => ({ useRouter: () => ({ push: mockPush }) }));
jest.mock('@/shared/utils/alert', () => ({ showAlert: jest.fn() }));
jest.mock('@/shared/utils/presentSheet', () => ({ presentSheet: jest.fn() }));
jest.mock('@/shared/api/storyListings.service', () => ({
  storyListingsService: { close: jest.fn(), deleteStories: jest.fn() },
}));
// The sheet's content, always rendered; dismiss is what we watch
const mockDismiss = jest.fn();
jest.mock('@/features/company-clients/components/ClientSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const { Text, View } = jest.requireActual('react-native');
  return {
    __esModule: true,
    default: forwardRef(function MockSheet(
      props: { title: string; children: React.ReactNode },
      ref: unknown,
    ) {
      useImperativeHandle(ref, () => ({ dismiss: mockDismiss }));
      return (
        <View>
          <Text testID="title">{props.title}</Text>
          {props.children}
        </View>
      );
    }),
  };
});

const api = storyListingsService as jest.Mocked<typeof storyListingsService>;
const onChanged = jest.fn();

const open = async () => {
  const ref = createRef<CloseListingHandle>();
  await render(<CloseListingSheet ref={ref} onChanged={onChanged} />);
  await act(async () =>
    ref.current?.start({ id: 'p1', dealLabel: 'تم التأجير', storyLabel: 'شقة · حولي' }),
  );
};
const press = (id: string) =>
  act(async () => {
    fireEvent.press(screen.getByTestId(id));
  });

beforeEach(() => jest.clearAllMocks());

describe('CloseListingSheet (B6)', () => {
  it('asks how first: nothing is closed by opening it', async () => {
    await open();
    expect(screen.getByText('تم التأجير')).toBeTruthy();
    expect(screen.getByText(CLOSING_TEXT.other)).toBeTruthy();
    expect(api.close).not.toHaveBeenCalled();
  });

  it('a deal with live stories: keep, announce or delete; nothing happens by itself', async () => {
    api.close.mockResolvedValue({ reason: 'RENTED', liveStories: 2 });
    await open();
    await press('close-listing-deal');
    expect(api.close).toHaveBeenCalledWith('p1', 'DEAL');
    expect(onChanged).toHaveBeenCalledWith(CLOSING_TEXT.closed);
    expect(screen.getByTestId('title').props.children).toBe('تم التأجير');
    expect(screen.getByTestId('close-listing-hint').props.children).toContain(
      'لديك قصتان نشطتان لهذا الإعلان.',
    );
    expect(api.deleteStories).not.toHaveBeenCalled();
    expect(mockPush).not.toHaveBeenCalled();

    await press('close-listing-keep');
    expect(mockDismiss).toHaveBeenCalled();
    expect(api.deleteStories).not.toHaveBeenCalled();
  });

  it('«نشر قصة» opens the composer already linked to the closed ad', async () => {
    api.close.mockResolvedValue({ reason: 'RENTED', liveStories: 0 });
    await open();
    await press('close-listing-deal');
    expect(screen.queryByTestId('close-listing-delete-stories')).toBeNull();
    await press('close-listing-announce');
    expect(mockPush).toHaveBeenCalledWith({
      pathname: '/stories/new',
      params: { propertyId: 'p1', propertyLabel: 'تم التأجير · شقة · حولي' },
    });
  });

  it('«حذف القصص» deletes them, then closes', async () => {
    api.close.mockResolvedValue({ reason: 'SOLD', liveStories: 3 });
    api.deleteStories.mockResolvedValue(undefined);
    await open();
    await press('close-listing-deal');
    await press('close-listing-delete-stories');
    expect(api.deleteStories).toHaveBeenCalledWith('p1');
    expect(onChanged).toHaveBeenLastCalledWith(CLOSING_TEXT.removed);
    expect(mockDismiss).toHaveBeenCalled();
  });

  it('another reason: no «تم …» story; with no live story there is nothing to ask', async () => {
    api.close.mockResolvedValueOnce({ reason: 'OTHER', liveStories: 1 });
    await open();
    await press('close-listing-other');
    expect(api.close).toHaveBeenCalledWith('p1', 'OTHER');
    expect(screen.queryByTestId('close-listing-announce')).toBeNull();
    expect(screen.getByTestId('close-listing-hint').props.children).toContain('«غير متاح»');
    expect(mockDismiss).not.toHaveBeenCalled();
  });

  it('another reason and no live story: it just closes', async () => {
    api.close.mockResolvedValue({ reason: 'OTHER', liveStories: 0 });
    await open();
    await press('close-listing-other');
    expect(mockDismiss).toHaveBeenCalled();
  });

  it('a failure is told, and the choices stay', async () => {
    api.close.mockRejectedValue(new Error('offline'));
    await open();
    await press('close-listing-deal');
    expect(showAlert).toHaveBeenCalled();
    expect(onChanged).not.toHaveBeenCalled();
    expect(screen.getByTestId('close-listing-deal')).toBeTruthy();
  });
});
