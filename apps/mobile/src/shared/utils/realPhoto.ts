/**
 * Whether a profile's photo URL is a real photo: not the API's no-image
 * stand-in, nor the app's old via.placeholder.com one that older accounts
 * still have (QA: a grey circle).
 */
export const isRealPhoto = (url?: string | null): url is string =>
  !!url &&
  /^https?:/.test(url) &&
  !url.includes('no-image') &&
  !/^https?:\/\/via\.placeholder\.com\//i.test(url);
