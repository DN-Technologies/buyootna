import { render } from '@testing-library/react-native';

import OfficeNavBar from '@/shared/components/office/OfficeNavBar';

import CompanyNavBar from '../CompanyNavBar';

// QA: back and ⋮ sat on grey circles, unlike the rest of the app
describe('profile nav bars', () => {
  it.each([
    ['company', CompanyNavBar],
    ['office', OfficeNavBar],
  ])('the %s profile’s back and ⋮ have no background', async (_name, NavBar) => {
    const { getByTestId } = await render(
      <NavBar onBack={jest.fn()} onOpenReport={jest.fn()} />,
    );
    for (const id of ['profile-back', 'profile-options']) {
      expect(getByTestId(id).props.className ?? '').not.toMatch(/\bbg-/);
    }
  });
});
