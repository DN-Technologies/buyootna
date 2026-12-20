import { render, screen } from '@testing-library/react-native';

import AuthGuardSheet from '../AuthGuardSheet';

jest.mock('@gorhom/bottom-sheet', () => {
  const { View } = jest.requireActual('react-native');
  return {
    BottomSheetModal: ({ children }: any) => <View>{children}</View>,
    BottomSheetView: ({ children }: any) => <View>{children}</View>,
    BottomSheetBackdrop: () => null,
  };
});
jest.mock('expo-router', () => ({ useRouter: () => ({ push: jest.fn() }) }));

// Owner QA (Android): «تسجيل دخول» showed as «تسجيل». A label as wide as its
// button can't lose a word to a wrong text measurement
it.each(['إنشاء حساب', 'تسجيل دخول', 'لاحقاً'])('«%s» spans its button on one line', async (label) => {
  await render(<AuthGuardSheet />);
  const text = screen.getByText(label);
  expect(text.props.numberOfLines).toBe(1);
  expect(String(text.props.className)).toContain('w-full text-center');
});
