import { act, fireEvent, render } from '@testing-library/react-native';
import { Platform } from 'react-native';

import ExpiryDatePicker from '../ExpiryDatePicker';

// The picker as a probe: its value, and a way to scroll it
let mockPicker: {
  value: Date;
  onChange: (event: { type: string }, date?: Date) => void;
};
jest.mock('@react-native-community/datetimepicker', () => (props: typeof mockPicker) => {
  mockPicker = props;
  return null;
});

const inAYear = new Date(Date.now() + 365 * 24 * 3600 * 1000);

// QA: on iPhone the expiry spinner never closed after picking a date
describe('ExpiryDatePicker', () => {
  afterEach(() => jest.restoreAllMocks());

  describe('iOS', () => {
    beforeEach(() => jest.replaceProperty(Platform, 'OS', 'ios'));

    it('keeps the scrolled date on the wheel, and «تم» closes it', async () => {
      const onChange = jest.fn();
      const onClose = jest.fn();
      const { getByTestId } = await render(
        <ExpiryDatePicker onChange={onChange} onClose={onClose} />,
      );

      await act(async () => mockPicker.onChange({ type: 'set' }, inAYear));
      expect(onChange).toHaveBeenLastCalledWith(inAYear);
      // It didn't jump back to today
      expect(mockPicker.value).toEqual(inAYear);
      expect(onClose).not.toHaveBeenCalled();

      await fireEvent.press(getByTestId('expiry-picker-done'));
      expect(onClose).toHaveBeenCalledTimes(1);
    });

    // QA: inline, the wheel stretched the verification sheet up under the
    // status bar; it now opens in its own window, closed by a tap outside
    it('opens in its own window, and a tap outside closes it', async () => {
      const onClose = jest.fn();
      const onChange = jest.fn();
      const { getByTestId } = await render(
        <ExpiryDatePicker onChange={onChange} onClose={onClose} />,
      );
      await fireEvent.press(getByTestId('expiry-picker-backdrop'));
      expect(onClose).toHaveBeenCalled();
      expect(onChange).not.toHaveBeenCalled();
    });

    it('«تم» without scrolling picks the date shown', async () => {
      const onChange = jest.fn();
      const { getByTestId } = await render(
        <ExpiryDatePicker initial={inAYear} onChange={onChange} onClose={jest.fn()} />,
      );
      expect(mockPicker.value).toEqual(inAYear);
      await fireEvent.press(getByTestId('expiry-picker-done'));
      expect(onChange).toHaveBeenCalledWith(inAYear);
    });
  });

  describe('Android', () => {
    beforeEach(() => jest.replaceProperty(Platform, 'OS', 'android'));

    it('the dialog closes on a pick, and a cancel changes nothing', async () => {
      const onChange = jest.fn();
      const onClose = jest.fn();
      const { queryByTestId } = await render(
        <ExpiryDatePicker onChange={onChange} onClose={onClose} />,
      );
      expect(queryByTestId('expiry-picker-done')).toBeNull();

      await act(async () => mockPicker.onChange({ type: 'dismissed' }));
      expect(onClose).toHaveBeenCalledTimes(1);
      expect(onChange).not.toHaveBeenCalled();

      await act(async () => mockPicker.onChange({ type: 'set' }, inAYear));
      expect(onChange).toHaveBeenCalledWith(inAYear);
    });
  });
});
