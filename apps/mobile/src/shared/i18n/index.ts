// Hermes has no Intl.PluralRules, which i18next needs for counts
import 'intl-pluralrules';

import { createInstance, type Resource } from 'i18next';

import arPlurals from './ar/plurals.json';
import common from './en/common.json';
import locations from './en/locations.json';
import propertyCategories from './en/propertyCategories.json';
import serviceCatalog from './en/serviceCatalog.json';
import shared from './en/shared.json';
import { type Language, language } from './language';

export { type Language, language } from './language';

/**
 * The Arabic text is the key: t('الباقات') is «الباقات» in Arabic and its
 * entry in en/*.json in English. Without an entry it stays Arabic, so a
 * missing translation never shows a raw key.
 *
 * - Values: t('مرحباً {{name}}', { name }).
 * - Two meanings: t('مكتب', { context: 'room' }) reads «مكتب_room».
 * - Counts: t('{{count}} إعلان', { count }), with its forms in both
 *   ar/plurals.json and en/*.json («…_one», «…_other», Arabic's «…_few»).
 *
 * A plain function, not a hook: the language only changes with a restart, so
 * it also works in module-level constants, Zod schemas and stores.
 *
 * Never pass it what is stored or sent to the API (service specialties and
 * request types are saved as Arabic strings): translate on display only.
 */
export function createTranslator(lng: Language, resources: Resource) {
  const instance = createInstance();
  instance.init({
    lng,
    fallbackLng: false,
    resources,
    initAsync: false,
    // Arabic sentences contain «.» and «:»
    keySeparator: false,
    nsSeparator: false,
    // React Native shows text as is; nothing to escape
    interpolation: { escapeValue: false },
    returnNull: false,
  });
  return (text: string, params?: Record<string, unknown>): string =>
    String(instance.t(text, params ?? {}));
}

export const t = createTranslator(language, {
  ar: { translation: arPlurals },
  en: {
    translation: {
      ...common,
      ...shared,
      ...serviceCatalog,
      ...locations,
      ...propertyCategories,
    },
  },
});

export const isEnglish = language === 'en';
