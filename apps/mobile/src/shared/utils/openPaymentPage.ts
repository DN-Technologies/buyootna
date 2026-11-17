import * as WebBrowser from 'expo-web-browser';

/**
 * Opens a payment page (Tap) and waits for it to come back to the app.
 *
 * A private (ephemeral) session: iOS otherwise asks first «"Buyootna" Wants
 * to Use "checkout.tap.company" to Sign In», which reads as a login and
 * scares people off while paying (owner). A payment page needs none of the
 * browser's saved logins or cookies.
 */
export function openPaymentPage(url: string, returnUrl: string) {
  return WebBrowser.openAuthSessionAsync(url, returnUrl, {
    preferEphemeralSession: true,
  });
}
