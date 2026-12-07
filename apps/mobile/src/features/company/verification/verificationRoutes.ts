// The «طلب التوثيق» pages, by the persona using them. An office's live under
// its own group (the push and notification routes the API sends match:
// verification-notifier.service.ts)

export function verificationRoutes(isOffice: boolean) {
  return isOffice
    ? {
        complete: '/(office)/(more)/office-verification',
        submit: '/(office)/(more)/office-verification-submit',
        renew: '/(office)/(more)/office-verification-submit?mode=renew',
        more: '/office-more',
      }
    : {
        complete: '/company-verification',
        submit: '/company-verification-submit',
        renew: '/company-verification-submit?mode=renew',
        more: '/company-more',
      };
}

// The submit page went back to the More tab after sending: its
// «تم إرسال طلبك بنجاح» sheet shows there, once
let sentPending = false;

export const markVerificationSent = () => {
  sentPending = true;
};

/** True once after a request was sent. */
export const consumeVerificationSent = () => {
  const sent = sentPending;
  sentPending = false;
  return sent;
};
