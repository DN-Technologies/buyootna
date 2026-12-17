import { act, render } from '@testing-library/react-native';

import type { ActivityItem } from '@/shared/hooks/properties/useMyActivity';

import { useCloseAd } from '../useCloseAd';

let mockFlag = false;
jest.mock('@/shared/hooks/config/useFeatureFlag', () => ({
  useFeatureFlag: (key: string) => key === 'business-stories' && mockFlag,
}));
const mockStart = jest.fn();
let mockOnChanged: (message: string) => void;
jest.mock('@/features/business-stories/closing/CloseListingSheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  return {
    __esModule: true,
    default: forwardRef((props: { onChanged: typeof mockOnChanged }, ref: unknown) => {
      mockOnChanged = props.onChanged;
      useImperativeHandle(ref, () => ({ start: mockStart }));
      return null;
    }),
  };
});

const confirm = jest.fn((_: unknown, onConfirm: () => void) => onConfirm());
const bulk = { markDone: jest.fn(async () => true), refresh: jest.fn() };
const notify = jest.fn();
let closeAd: (id: string) => void;

function Host() {
  const closing = useCloseAd({
    ads: [{ id: 'p1', listingType: 'RENT', category: 'APARTMENT', location: 'حولي' } as ActivityItem],
    sheets: { current: { confirm } },
    bulk: bulk as never,
    notify,
  });
  closeAd = closing.closeAd;
  return closing.sheet;
}

beforeEach(() => {
  jest.clearAllMocks();
  mockFlag = false;
});

it('Business Stories off: the confirmation and the plain close, as before', async () => {
  await render(<Host />);
  await act(async () => closeAd('p1'));
  expect(confirm).toHaveBeenCalledWith(
    { kind: 'markDone', label: 'تم التأجير' },
    expect.any(Function),
  );
  expect(bulk.markDone).toHaveBeenCalledWith('p1');
  expect(mockStart).not.toHaveBeenCalled();
});

it('on: its sheet instead, and the ads refresh once it closed one', async () => {
  mockFlag = true;
  await render(<Host />);
  await act(async () => closeAd('p1'));
  expect(mockStart).toHaveBeenCalledWith({
    id: 'p1',
    dealLabel: 'تم التأجير',
    storyLabel: 'شقة · حولي',
  });
  expect(confirm).not.toHaveBeenCalled();
  expect(bulk.markDone).not.toHaveBeenCalled();

  mockOnChanged('تم');
  expect(bulk.refresh).toHaveBeenCalled();
  expect(notify).toHaveBeenCalledWith('تم');
});

it('an ad that isn’t in the list does nothing', async () => {
  await render(<Host />);
  await act(async () => closeAd('other'));
  expect(confirm).not.toHaveBeenCalled();
});
