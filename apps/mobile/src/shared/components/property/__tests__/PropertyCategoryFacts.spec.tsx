import { render } from '@testing-library/react-native';

import PropertyCategoryFacts from '../PropertyCategoryFacts';

// Owner: «المعلن هو المالك» sat cramped in its badge
describe('PropertyCategoryFacts owner badge', () => {
  it('gives «المعلن هو المالك» a 22px line', async () => {
    const { getByTestId } = await render(
      <PropertyCategoryFacts category="BUILDING" type="SALE" isOwner />,
    );
    expect(getByTestId('property-owner-badge-text')).toHaveStyle({
      lineHeight: 22,
    });
  });

  it('shows no badge when the advertiser is not the owner', async () => {
    const { queryByTestId } = await render(
      <PropertyCategoryFacts category="BUILDING" type="SALE" />,
    );
    expect(queryByTestId('property-owner-badge')).toBeNull();
  });
});
