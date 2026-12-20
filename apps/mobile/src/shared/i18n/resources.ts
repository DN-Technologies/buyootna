// Every feature's text, by file: ar/<feature>.json and en/<feature>.json.
// A new feature file is added to both lists (lint:i18n checks).
import arAccount from './ar/account.json';
import arChat from './ar/chat.json';
import arCommon from './ar/common.json';
import arErrors from './ar/errors.json';
import arInvoices from './ar/invoices.json';
import arLocations from './ar/locations.json';
import arMedia from './ar/media.json';
import arProfile from './ar/profile.json';
import arProperty from './ar/property.json';
import arPropertyCategories from './ar/propertyCategories.json';
import arServiceCatalog from './ar/serviceCatalog.json';
import arSettings from './ar/settings.json';
import arTime from './ar/time.json';
import arWorkingHours from './ar/workingHours.json';
import enAccount from './en/account.json';
import enChat from './en/chat.json';
import enCommon from './en/common.json';
import enErrors from './en/errors.json';
import enInvoices from './en/invoices.json';
import enLocations from './en/locations.json';
import enMedia from './en/media.json';
import enProfile from './en/profile.json';
import enProperty from './en/property.json';
import enPropertyCategories from './en/propertyCategories.json';
import enServiceCatalog from './en/serviceCatalog.json';
import enSettings from './en/settings.json';
import enTime from './en/time.json';
import enWorkingHours from './en/workingHours.json';

export const ar = {
  account: arAccount,
  chat: arChat,
  common: arCommon,
  errors: arErrors,
  invoices: arInvoices,
  locations: arLocations,
  media: arMedia,
  profile: arProfile,
  property: arProperty,
  propertyCategories: arPropertyCategories,
  serviceCatalog: arServiceCatalog,
  settings: arSettings,
  time: arTime,
  workingHours: arWorkingHours,
};

export const en = {
  account: enAccount,
  chat: enChat,
  common: enCommon,
  errors: enErrors,
  invoices: enInvoices,
  locations: enLocations,
  media: enMedia,
  profile: enProfile,
  property: enProperty,
  propertyCategories: enPropertyCategories,
  serviceCatalog: enServiceCatalog,
  settings: enSettings,
  time: enTime,
  workingHours: enWorkingHours,
};

/**
 * The key of a stored Arabic value in one of the data files: «التشطيب» ->
 * «finishing». Stored and sent values stay Arabic; only the display is
 * looked up.
 */
export function keysOfValues(file: Record<string, string>): Map<string, string> {
  return new Map(Object.entries(file).map(([key, value]) => [value, key]));
}
