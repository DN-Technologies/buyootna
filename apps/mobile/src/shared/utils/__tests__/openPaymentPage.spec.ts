import * as WebBrowser from 'expo-web-browser';

import { openPaymentPage } from '../openPaymentPage';

jest.mock('expo-web-browser', () => ({ openAuthSessionAsync: jest.fn() }));

describe('openPaymentPage', () => {
  // Owner: no «Wants to Use "checkout.tap.company" to Sign In» while paying
  it('opens the payment page in a private session, back to the app', async () => {
    (WebBrowser.openAuthSessionAsync as jest.Mock).mockResolvedValue({ type: 'cancel' });

    await openPaymentPage('https://checkout.tap.company/x', 'buyootna://payment');

    expect(WebBrowser.openAuthSessionAsync).toHaveBeenCalledWith(
      'https://checkout.tap.company/x',
      'buyootna://payment',
      { preferEphemeralSession: true },
    );
  });
});
