import { render } from '@testing-library/react-native';
import { StyleSheet } from 'react-native';

import OfficeProfileCard from '../OfficeProfileCard';

// Owner: the licence and the description sat on the left. With the app
// forced RTL, iOS swaps textAlign 'right' to the left: these lines start on
// the right through their writing direction alone
describe('OfficeProfileCard', () => {
  it('lays the licence and the description out right to left', async () => {
    const { getByTestId } = await render(
      <OfficeProfileCard
        displayName="مكتبي التجريبي"
        licenseNumber="PULSE-DEMO-OFFICE"
        description="مكتب متخصص في بيع وتأجير العقارات السكنية والتجارية"
        onOpenAccountSelector={jest.fn()}
        onEditPress={jest.fn()}
      />,
    );

    for (const id of ['office-profile-license', 'office-profile-description']) {
      const style = StyleSheet.flatten(getByTestId(id).props.style);
      expect(style.writingDirection).toBe('rtl');
      expect(style.textAlign).toBeUndefined();
    }
    expect(getByTestId('office-profile-license')).toHaveTextContent(
      'الرخصة: PULSE-DEMO-OFFICE',
    );
  });
});
