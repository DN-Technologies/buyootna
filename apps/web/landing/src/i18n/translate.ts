import type { Locale } from './config'
import { MESSAGES, type Messages } from './messages'

export type TranslateParams = Record<string, string | number>
export type Translate = (key: string, params?: TranslateParams) => string

function lookup(messages: Messages, key: string): string | undefined {
  let node: unknown = messages
  for (const part of key.split('.')) {
    if (node === null || typeof node !== 'object') return undefined
    node = (node as Record<string, unknown>)[part]
  }
  return typeof node === 'string' ? node : undefined
}

/**
 * `t('nav.home')`, `t('home.count', { n: 3 })`. A key missing in English
 * falls back to the Arabic, then to the key itself, so a gap never breaks
 * a page (scripts/check-i18n.mjs fails the build on gaps).
 */
export function translator(locale: Locale): Translate {
  const messages = MESSAGES[locale]
  return (key, params) => {
    const text = lookup(messages, key) ?? lookup(MESSAGES.ar, key) ?? key
    if (!params) return text
    return text.replace(/\{\{(\w+)\}\}/g, (match, name: string) =>
      name in params ? String(params[name]) : match,
    )
  }
}
