// The dev site talks to the dev API and hands over to Buyootna Beta
// (docs/architecture/environments.md); the real site to the real app
const IS_DEV_SITE = (process.env.NEXT_PUBLIC_API_URL ?? '').includes('.dev.')

/** Where shared links point, whichever domain served the page. */
export const SITE_URL = IS_DEV_SITE
  ? 'https://dev.buyootna.com'
  : 'https://buyootna.com'

const APP_SCHEME = IS_DEV_SITE ? 'buyootnabeta' : 'buyootnamobile'

/** Opens a screen of the app: appLink('company/<id>'). */
export const appLink = (path: string) => `${APP_SCHEME}://${path}`

// Links and contact details shown on the public site.
// TODO(content): Google Play (the app isn't published there yet) and the
// social links are placeholders until the real ones are supplied; replace
// them here and every button follows.
export const STORE_LINKS = {
  // No country in it: Apple opens the visitor's own store
  appStore: 'https://apps.apple.com/app/id6824025096',
  googlePlay: '#',
}

export const SOCIAL_LINKS = {
  facebook: '#',
  instagram: '#',
  x: '#',
}

export const CONTACT = {
  phone: '99507399',
  whatsapp: '99507399',
  email: 'Dar-alnokhba@hotmail.com',
  // The support inbox, the same one the mobile app's contact screen shows
  supportEmail: 'buyootna@hotmail.com',
}

// Anything that needs an account sends the visitor to sign in
export const LOGIN_PATH = '/auth/login'
export const SIGNUP_PATH = '/auth/signup'
