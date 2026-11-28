// QA: «تسجيل الخروج» tapped right after «تراجع» did nothing: the sheet was
// still sliding away, and opening a closing sheet is ignored
import type { BottomSheetModal } from '@gorhom/bottom-sheet';
import { act, render } from '@testing-library/react-native';
import { createRef } from 'react';

import LogoutBottomSheet from '../LogoutBottomSheet';

const mockPresent = jest.fn();
const mockDismiss = jest.fn();
let mockProps: { onDismiss?: () => void; onAnimate?: (from: number, to: number) => void } = {};
// The real sheet finishes closing later (an animation): onDismiss is called
// only when the test says it has closed
jest.mock('@gorhom/bottom-sheet', () => {
  const { forwardRef, useImperativeHandle } = jest.requireActual('react');
  const { View } = jest.requireActual('react-native');
  return {
    BottomSheetBackdrop: () => null,
    BottomSheetModal: forwardRef(function MockSheet(
      props: { children: unknown; onDismiss?: () => void },
      ref: unknown,
    ) {
      mockProps = props;
      useImperativeHandle(ref, () => ({ present: mockPresent, dismiss: mockDismiss }));
      return <View>{props.children as never}</View>;
    }),
  };
});
jest.mock('@/shared/components/ui/SafeBottomSheetView', () => {
  const { View } = jest.requireActual('react-native');
  return function MockSafeBottomSheetView({ children }: { children: unknown }) {
    return <View>{children as never}</View>;
  };
});

describe('LogoutBottomSheet', () => {
  it('reopens on the tap made while it was still closing, and only then', async () => {
    const ref = createRef<BottomSheetModal>();
    await render(<LogoutBottomSheet ref={ref} onLogout={jest.fn()} />);

    // Closed: «تسجيل الخروج» opens it at once
    act(() => ref.current?.present());
    expect(mockPresent).toHaveBeenCalledTimes(1);

    // «تراجع», then tapped again (twice, even) before the slide-out ended:
    // nothing yet, then it opens once it has closed
    act(() => ref.current?.dismiss());
    expect(mockDismiss).toHaveBeenCalledTimes(1);
    act(() => ref.current?.present());
    act(() => ref.current?.present());
    expect(mockPresent).toHaveBeenCalledTimes(1);
    act(() => mockProps.onDismiss?.());
    expect(mockPresent).toHaveBeenCalledTimes(2);

    // Closed with nothing pending: it stays closed
    act(() => ref.current?.dismiss());
    act(() => mockProps.onDismiss?.());
    expect(mockPresent).toHaveBeenCalledTimes(2);

    // Closed by a drag or the backdrop counts as closing too
    act(() => ref.current?.present());
    expect(mockPresent).toHaveBeenCalledTimes(3);
    act(() => mockProps.onAnimate?.(0, -1));
    act(() => ref.current?.present());
    expect(mockPresent).toHaveBeenCalledTimes(3);
    act(() => mockProps.onDismiss?.());
    expect(mockPresent).toHaveBeenCalledTimes(4);
  });
});
