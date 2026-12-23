// The site's text, one JSON file per area, the same files in ar/ and en/.
// Keys are English names (owner rule); ar/ holds the text the site always
// showed. scripts/check-i18n.mjs keeps the two languages in step.
import type { Locale } from '../config'

import arAccountType from './ar/accountType.json'
import arCards from './ar/cards.json'
import arCommon from './ar/common.json'
import arHome from './ar/home.json'
import arLayout from './ar/layout.json'
import arLists from './ar/lists.json'
import arMeta from './ar/meta.json'
import arForms from './ar/forms.json'
import arPages from './ar/pages.json'
import arAuth from './ar/auth.json'
import arInvoice from './ar/invoice.json'
import arReel from './ar/reel.json'
import arProfile from './ar/profile.json'
import arProperty from './ar/property.json'
import arListing from './ar/listing.json'
import enAccountType from './en/accountType.json'
import enCards from './en/cards.json'
import enCommon from './en/common.json'
import enHome from './en/home.json'
import enLayout from './en/layout.json'
import enLists from './en/lists.json'
import enMeta from './en/meta.json'
import enForms from './en/forms.json'
import enPages from './en/pages.json'
import enAuth from './en/auth.json'
import enInvoice from './en/invoice.json'
import enReel from './en/reel.json'
import enProfile from './en/profile.json'
import enProperty from './en/property.json'
import enListing from './en/listing.json'

const ar = {
  accountType: arAccountType,
  cards: arCards,
  common: arCommon,
  home: arHome,
  layout: arLayout,
  lists: arLists,
  meta: arMeta,
  forms: arForms,
  pages: arPages,
  auth: arAuth,
  invoice: arInvoice,
  reel: arReel,
  profile: arProfile,
  property: arProperty,
  listing: arListing,
}

export type Messages = typeof ar

const en: Messages = {
  accountType: enAccountType,
  cards: enCards,
  common: enCommon,
  home: enHome,
  layout: enLayout,
  lists: enLists,
  meta: enMeta,
  forms: enForms,
  pages: enPages,
  auth: enAuth,
  invoice: enInvoice,
  reel: enReel,
  profile: enProfile,
  property: enProperty,
  listing: enListing,
}

export const MESSAGES: Record<Locale, Messages> = { ar, en }
