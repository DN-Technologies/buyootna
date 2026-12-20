// Hermes has no Intl.PluralRules, which i18next needs for counts
import 'intl-pluralrules';

import { createInstance, type Resource } from 'i18next';

import { type Language, language } from './language';
import { ar, en } from './resources';

export { type Language, language } from './language';

/**
 * Named English keys, by feature: t('settings.language.title'). The first
 * part is the file: ar/settings.json has the Arabic, en/settings.json the
 * English (owner, 2026-12-20).
 *
 * - Arabic is the default and the fallback: a key without English shows its
 *   Arabic, never the key (lint:i18n reports it).
 * - Values: t('profile.activeAgo', { ago }), with {{ago}} in both files.
 * - Counts: t('time.minutesAgo', { count }), with «minutesAgo_one»,
 *   «minutesAgo_other» in each file (Arabic may add _zero, _two, _few,
 *   _many; a missing one reads _other).
 * - Two meanings of a word: two keys, or a context, «key_room».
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
    fallbackLng: 'ar',
    resources,
    initAsync: false,
    keySeparator: '.',
    nsSeparator: false,
    // React Native shows text as is; nothing to escape
    interpolation: { escapeValue: false },
    returnNull: false,
    returnEmptyString: false,
  });
  return (key: string, params?: Record<string, unknown>): string =>
    String(instance.t(key, params ?? {}));
}

export const t = createTranslator(language, {
  ar: { translation: ar },
  en: { translation: en },
});

export const isEnglish = language === 'en';
