import { fireEvent, render } from '@testing-library/react-native';

import { OfficePlanQuotaSelector } from '../OfficePlanQuotaSelector';

// QA: an office saw only «لديك 1», not which kind of ad it was. It now gets
// the company's and individual's cards: «إعلان عادي» / «إعلان مميز».
describe('OfficePlanQuotaSelector', () => {
  it('«اختر نوع اعلانك»: «إعلان عادي» and «إعلان مميز» with their counts; a tap picks one', async () => {
    const onSelectPlan = jest.fn();
    const { getByText, getByTestId } = await render(
      <OfficePlanQuotaSelector
        selectedPlan="normal"
        onSelectPlan={onSelectPlan}
        normalQuota={5}
        featuredQuota={2}
      />,
    );
    expect(getByText('اختر نوع اعلانك')).toBeTruthy();
    expect(getByText('إعلان عادي')).toBeTruthy();
    expect(getByText('إعلان مميز')).toBeTruthy();
    expect(getByText('5')).toBeTruthy();
    expect(getByText('2')).toBeTruthy();
    expect(getByTestId('ad-level-normal').props.accessibilityState.selected).toBe(true);
    expect(getByTestId('ad-level-premium').props.accessibilityState.selected).toBe(false);

    await fireEvent.press(getByTestId('ad-level-premium'));
    expect(onSelectPlan).toHaveBeenCalledWith('featured');
  });

  it('with only normal ads: both kinds named, «إعلان مميز» greyed out with 0', async () => {
    const onSelectPlan = jest.fn();
    const { getByText, getByTestId } = await render(
      <OfficePlanQuotaSelector
        selectedPlan="normal"
        onSelectPlan={onSelectPlan}
        normalQuota={9}
        featuredQuota={0}
      />,
    );
    expect(getByText('إعلان عادي')).toBeTruthy();
    expect(getByText('9')).toBeTruthy();
    expect(getByTestId('ad-level-premium').props.accessibilityState.disabled).toBe(true);
    await fireEvent.press(getByTestId('ad-level-premium'));
    expect(onSelectPlan).not.toHaveBeenCalled();
  });
});
