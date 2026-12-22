import * as fs from 'fs';
import * as path from 'path';

/**
 * The API's English, looked up from its Arabic (docs/ai/architecture.md,
 * "Languages").
 *
 * Messages are still thrown and returned in Arabic, exactly as before, so
 * Arabic answers, older apps and the admin portal are unchanged. Each one
 * has a named key in src/i18n/ar/<feature>.json, byte for byte, and its
 * English under the same key in src/i18n/en/. For an English request the
 * exception filter and the response interceptor find the key from the
 * Arabic and answer with the English.
 *
 * A message built with values («يرجى الانتظار 30 ثانية…») is written once
 * with {{names}}; the values are read back out of the Arabic and put into
 * the English. A value that is itself a known text (a duration, an account
 * type) is translated too. Names like {{n}}, {{count}}, {{max}} only match
 * digits.
 *
 * Text typed by people (names, descriptions) never goes through here: only
 * the API's own `message`.
 */

type Flat = Record<string, string>;

interface Template {
  key: string;
  pattern: RegExp;
  names: string[];
  // Longer fixed text first: the most specific template wins
  weight: number;
}

const NUMERIC =
  /^(n|count|max|min|seconds|minutes|hours|days|limit|total|number)\d*$/i;
const PARAM = /\{\{\s*(\w+)\s*\}\}/g;

function flatten(obj: unknown, prefix = '', out: Flat = {}): Flat {
  if (obj && typeof obj === 'object') {
    for (const [k, v] of Object.entries(obj as Record<string, unknown>)) {
      const key = prefix ? `${prefix}.${k}` : k;
      if (typeof v === 'string') out[key] = v;
      else flatten(v, key, out);
    }
  }
  return out;
}

const escapeRegex = (text: string) =>
  text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

// The legacy errors.json (class-validator's English defaults, read by
// nestjs-i18n) is not part of these
const LEGACY = new Set(['errors']);

export function loadLanguage(dir: string): Flat {
  const out: Flat = {};
  if (!fs.existsSync(dir)) return out;
  for (const file of fs.readdirSync(dir).sort()) {
    if (!file.endsWith('.json')) continue;
    const ns = file.slice(0, -'.json'.length);
    if (LEGACY.has(ns)) continue;
    const data: unknown = JSON.parse(
      fs.readFileSync(path.join(dir, file), 'utf8'),
    );
    flatten(data, ns, out);
  }
  return out;
}

export class ApiText {
  private readonly exact = new Map<string, string>();
  private readonly templates: Template[] = [];

  constructor(
    readonly ar: Flat,
    readonly en: Flat,
  ) {
    for (const [key, text] of Object.entries(ar)) {
      if (!text.includes('{{')) {
        if (!this.exact.has(text)) this.exact.set(text, key);
        continue;
      }
      const names: string[] = [];
      let source = '';
      let last = 0;
      for (const m of text.matchAll(PARAM)) {
        source += escapeRegex(text.slice(last, m.index));
        names.push(m[1]);
        source += NUMERIC.test(m[1])
          ? '([0-9\\u0660-\\u0669.,]+)'
          : '([\\s\\S]+?)';
        last = m.index + m[0].length;
      }
      source += escapeRegex(text.slice(last));
      this.templates.push({
        key,
        pattern: new RegExp(`^${source}$`),
        names,
        weight: text.replace(PARAM, '').length,
      });
    }
    this.templates.sort((a, b) => b.weight - a.weight);
  }

  /** The Arabic message in English; as it is when it has none. */
  toEnglish(text: string): string {
    return this.translate(text, 0) ?? text;
  }

  private translate(text: string, depth: number): string | undefined {
    const trimmed = text.trim();
    const key = this.exact.get(trimmed);
    if (key) return this.en[key];
    for (const t of this.templates) {
      const m = t.pattern.exec(trimmed);
      if (!m) continue;
      const english = this.en[t.key];
      if (!english) return undefined;
      const values: Record<string, string> = {};
      t.names.forEach((name, i) => {
        values[name] = depth < 2 ? this.value(m[i + 1], depth + 1) : m[i + 1];
      });
      return english.replace(PARAM, (_, name: string) => values[name] ?? '');
    }
    return undefined;
  }

  // A value inside a message: a known text («3 أيام», «شركة»), or a list of
  // them («شركة أو مكتب»); anything else (a name, a number) as it is
  private value(text: string, depth: number): string {
    const whole = this.translate(text, depth);
    if (whole !== undefined) return whole;
    for (const [ar, en] of [
      [' أو ', ' or '],
      ['، ', ', '],
    ] as const) {
      if (!text.includes(ar)) continue;
      const parts = text.split(ar).map((p) => this.translate(p, depth));
      if (parts.every((p) => p !== undefined)) return parts.join(en);
    }
    return text;
  }
}

let shared: ApiText | undefined;

/** The texts in src/i18n (dist/src/i18n once built), loaded once. */
export function apiText(): ApiText {
  if (!shared) {
    const root = path.join(__dirname, '..', '..', 'i18n');
    shared = new ApiText(
      loadLanguage(path.join(root, 'ar')),
      loadLanguage(path.join(root, 'en')),
    );
  }
  return shared;
}
