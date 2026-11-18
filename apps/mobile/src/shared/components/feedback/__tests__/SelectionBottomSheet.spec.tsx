import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { fireEvent, render, within } from '@testing-library/react-native';
import { createRef } from 'react';

import { SPECIALTIES } from '@/shared/data/serviceCatalog';

import SelectionBottomSheet from '../SelectionBottomSheet';

// Records what the sheet is given, so its sizing can be checked
const mockSheetProps: Record<string, unknown>[] = [];
jest.mock('@gorhom/bottom-sheet', () => {
  const actual = jest.requireActual('../../../../../__mocks__/@gorhom/bottom-sheet');
  const { forwardRef } = jest.requireActual('react');
  return {
    ...actual,
    BottomSheetModal: forwardRef((props: Record<string, unknown>, ref: unknown) => {
      mockSheetProps.push(props);
      return <actual.BottomSheetModal {...props} ref={ref} />;
    }),
  };
});
jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 34, left: 0, right: 0 }),
}));

// QA: in company sign-up, the last «التخصص» options couldn't be scrolled to
describe('SelectionBottomSheet', () => {
  beforeEach(() => {
    mockSheetProps.length = 0;
  });

  it('every option is in the sheet\'s own scroll list, which ends clear of the home bar', async () => {
    const onSelect = jest.fn();
    const { getByTestId } = await render(
      <SelectionBottomSheet
        ref={createRef<BottomSheetModal>()}
        title="اختر التخصص"
        options={SPECIALTIES}
        onSelect={onSelect}
      />,
    );

    // Fixed heights: sized to its content, the list ran past the screen
    expect(mockSheetProps.at(-1)).toMatchObject({
      enableDynamicSizing: false,
      snapPoints: ['50%', '75%'],
    });
    const list = getByTestId('selection-sheet-list');
    expect(list.props.contentContainerStyle).toMatchObject({ paddingBottom: 34 + 32 });

    const last = SPECIALTIES[SPECIALTIES.length - 1];
    for (const option of SPECIALTIES) {
      expect(within(list).getByText(option)).toBeTruthy();
    }
    await fireEvent.press(within(list).getByText(last));
    expect(onSelect).toHaveBeenCalledWith(last);
  });
});
