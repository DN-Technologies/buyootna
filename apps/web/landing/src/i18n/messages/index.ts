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
import enAccountType from './en/accountType.json'
import enCards from './en/cards.json'
import enCommon from './en/common.json'
import enHome from './en/home.json'
import enLayout from './en/layout.json'
import enLists from './en/lists.json'
import enMeta from './en/meta.json'

const ar = {
  accountType: arAccountType,
  cards: arCards,
  common: arCommon,
  home: arHome,
  layout: arLayout,
  lists: arLists,
  meta: arMeta,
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
}

export const MESSAGES: Record<Locale, Messages> = { ar, en }
