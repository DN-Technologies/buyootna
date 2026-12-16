// QA (High): an office that never gave a licence showed «رقم الرخصة 2454685»,
// a sample number the component fell back to
import { render } from '@testing-library/react-native';

import OfficeWorkingHours from '../OfficeWorkingHours';

describe('OfficeWorkingHours: رقم الرخصة', () => {
  it('shows the number the office gave', async () => {
    const screen = await render(<OfficeWorkingHours licenseNumber="LIC-9988" />);
    expect(screen.getByText('رقم الرخصة LIC-9988')).toBeTruthy();
  });

  it.each([undefined, null, ''])('no licence (%p): no row, nothing made up', async (value) => {
    const screen = await render(<OfficeWorkingHours licenseNumber={value} />);
    expect(screen.queryByText(/رقم الرخصة/)).toBeNull();
    expect(screen.queryByText(/2454685/)).toBeNull();
  });
});
