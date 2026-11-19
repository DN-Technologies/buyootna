import { fireEvent, render } from '@testing-library/react-native';

import { OfficePlanQuotaSelector } from '../OfficePlanQuotaSelector';

// Figma 4494:141833 / 4494:142107 (two kinds), 4494:141944 (one kind)
describe('OfficePlanQuotaSelector', () => {
  it('«اختر نوع اعلانك»: عادي and فضي with their real counts; a tap picks one', async () => {
    const onSelectPlan = jest.fn();
    const { getByText, getByTestId } = await render(
      <OfficePlanQuotaSelector
        selectedPlan="normal"
        onSelectPlan={onSelectPlan}
        normalQuota={5}
        silverQuota={2}
      />,
    );
    expect(getByText('اختر نوع اعلانك')).toBeTruthy();
    expect(getByText('5 عادي')).toBeTruthy();
    expect(getByText('2 فضي')).toBeTruthy();
    expect(getByTestId('plan-quota-normal').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('plan-quota-silver').props.accessibilityState.selected).toBe(false);

    await fireEvent.press(getByTestId('plan-quota-silver'));
    expect(onSelectPlan).toHaveBeenCalledWith('silver');
  });

  it('with only عادي ads: «نوع اعلانك» and one card with the count', async () => {
    const { getByText, queryByTestId } = await render(
      <OfficePlanQuotaSelector
        selectedPlan="normal"
        onSelectPlan={jest.fn()}
        normalQuota={9}
        silverQuota={0}
      />,
    );
    expect(getByText('نوع اعلانك')).toBeTruthy();
    expect(getByText('9')).toBeTruthy();
    expect(queryByTestId('plan-quota-silver')).toBeNull();
  });
});
