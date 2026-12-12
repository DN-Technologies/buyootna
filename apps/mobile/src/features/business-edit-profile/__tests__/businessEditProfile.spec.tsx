import { fireEvent, render } from '@testing-library/react-native';

import LicenseReadOnlySection from '../LicenseReadOnlySection';
import PhoneCodeHint from '../PhoneCodeHint';

// «ارسال رمز التحقق» under the phone (Figma 10629:85557 / 85593)
describe('PhoneCodeHint', () => {
  it('is grey and does nothing until there is a new number', async () => {
    const onSend = jest.fn();
    const { getByTestId } = await render(
      <PhoneCodeHint state="idle" onSend={onSend} />,
    );
    fireEvent.press(getByTestId('phone-code-send'));
    expect(onSend).not.toHaveBeenCalled();
    expect(getByTestId('phone-code-send').props.accessibilityState.disabled).toBe(
      true,
    );
  });

  it('sends the code once a new number is typed', async () => {
    const onSend = jest.fn();
    const { getByTestId } = await render(
      <PhoneCodeHint state="ready" onSend={onSend} />,
    );
    fireEvent.press(getByTestId('phone-code-send'));
    expect(onSend).toHaveBeenCalledTimes(1);
  });

  it('shows «جاري ارسال رمز التحقق...» while sending, nothing once proven', async () => {
    const { getByText, rerender, queryByTestId } = await render(
      <PhoneCodeHint state="sending" onSend={jest.fn()} />,
    );
    expect(getByText('جاري ارسال رمز التحقق...')).toBeTruthy();
    await rerender(<PhoneCodeHint state="verified" onSend={jest.fn()} />);
    expect(queryByTestId('phone-code-send')).toBeNull();
    expect(queryByTestId('phone-code-sending')).toBeNull();
  });
});

// «الرخصة», read only: changed through «طلب التوثيق» (owner)
describe('LicenseReadOnlySection', () => {
  it('shows the licence on file and opens «طلب التوثيق» to change it', async () => {
    const onUpdateLicense = jest.fn();
    const { getByTestId } = await render(
      <LicenseReadOnlySection
        license={{
          activity: 'تشطيبات،بناء،ديكور،كهرباء',
          number: '6743963845',
          expiry: '2027-04-15T00:00:00.000Z',
          fileUrl: null,
        }}
        onUpdateLicense={onUpdateLicense}
      />,
    );
    expect(getByTestId('license-number')).toHaveTextContent('6743963845');
    expect(getByTestId('license-expiry')).toHaveTextContent('15 أبريل 2027');
    fireEvent.press(getByTestId('license-upload'));
    fireEvent.press(getByTestId('license-update'));
    expect(onUpdateLicense).toHaveBeenCalledTimes(2);
  });
});
