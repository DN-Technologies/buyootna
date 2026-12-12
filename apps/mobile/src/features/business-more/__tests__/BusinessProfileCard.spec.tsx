import { fireEvent, render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import BusinessProfileCard from '../BusinessProfileCard';

jest.mock('react-native-safe-area-context', () => ({
  ...jest.requireActual('react-native-safe-area-context'),
  useSafeAreaInsets: () => ({ top: 47, bottom: 0, left: 0, right: 0 }),
}));

// «المزيد»'s card for a company or an office (Figma 11312:196301)
describe('BusinessProfileCard', () => {
  const props = {
    type: 'OFFICE' as const,
    displayName: 'دار العقار الحديث',
    accountTypeLabel: 'مكتب',
    licenseNumber: '2454685',
    description: 'شركة متخصصة في صيانة وتركيب وتعديل كافة الاعمال الكهربائية.',
    location: 'السالمية • شمال غرب صليبيخات',
    onOpenAccountSelector: jest.fn(),
    onEditPress: jest.fn(),
  };

  it('shows the name, chip, licence, bio and place', async () => {
    const { getByText, getByTestId } = await render(
      <BusinessProfileCard {...props} />,
    );
    expect(getByText('دار العقار الحديث')).toBeTruthy();
    expect(getByText('مكتب')).toBeTruthy();
    expect(getByTestId('profile-card-license')).toHaveTextContent(
      'الرخصة: 2454685',
    );
    expect(getByText(props.description)).toBeTruthy();
    expect(getByText(props.location)).toBeTruthy();
  });

  // Owner: with the app forced RTL, iOS swaps textAlign 'right' to the
  // left; these lines start on the right through their writing direction
  it('lays the licence, bio and place out right to left', async () => {
    const { getByTestId } = await render(<BusinessProfileCard {...props} />);
    for (const id of [
      'profile-card-license',
      'profile-card-description',
      'profile-card-location',
    ]) {
      const style = StyleSheet.flatten(getByTestId(id).props.style);
      expect(style.writingDirection).toBe('rtl');
      expect(style.textAlign).toBeUndefined();
    }
  });

  it('runs the cover under the status bar: 100 below it', async () => {
    const { getByTestId } = await render(<BusinessProfileCard {...props} />);
    expect(
      StyleSheet.flatten(getByTestId('profile-card-cover').props.style).height,
    ).toBe(147);
  });

  it('opens the switcher from the chip and the editor from تعديل', async () => {
    const onOpenAccountSelector = jest.fn();
    const onEditPress = jest.fn();
    const { getByTestId } = await render(
      <BusinessProfileCard
        {...props}
        onOpenAccountSelector={onOpenAccountSelector}
        onEditPress={onEditPress}
      />,
    );
    fireEvent.press(getByTestId('account-type-chip'));
    fireEvent.press(getByTestId('profile-card-edit'));
    expect(onOpenAccountSelector).toHaveBeenCalledTimes(1);
    expect(onEditPress).toHaveBeenCalledTimes(1);
  });

  it('leaves out what the business never entered', async () => {
    const { queryByTestId } = await render(
      <BusinessProfileCard
        {...props}
        licenseNumber={null}
        description={null}
        location={null}
      />,
    );
    expect(queryByTestId('profile-card-license')).toBeNull();
    expect(queryByTestId('profile-card-description')).toBeNull();
    expect(queryByTestId('profile-card-location')).toBeNull();
  });
});
