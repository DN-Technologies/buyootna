import { render, screen } from '@testing-library/react-native';

import SuccessModal from '../SuccessModal';

jest.mock('react-native-safe-area-context', () => ({
  useSafeAreaInsets: () => ({ top: 0, bottom: 0, left: 0, right: 0 }),
}));

describe('SuccessModal (ad published)', () => {
  // Owner: the green badge's sides were cut off (a hand-drawn copy ran
  // past its box); it's now the app's success icon at its own size
  it("shows the app's success badge, whole, above the message", async () => {
    await render(<SuccessModal visible onClose={jest.fn()} propertyId="p1" />);
    const badge = screen.getByTestId('ad-success-badge');
    expect(JSON.stringify(badge.props.source)).toContain('success-icon.svg');
    expect(JSON.stringify(badge.props.style)).toContain('"width":74');
    expect(JSON.stringify(badge.props.style)).toContain('"height":75');
    expect(screen.getByText('تم إضافة الاعلان بنجاح!')).toBeTruthy();
  });
});
