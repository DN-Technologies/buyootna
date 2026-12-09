/**
 * Prices read from the official pricing pages on 2026-12-09 (progress.md
 * §16.2). Used only to turn *reported* usage into cost; re-check the pages
 * before any real run, and keep the read date on every report.
 */
export interface PriceEntry {
  modelId: string;
  /** USD per 1M tokens */
  inputPerMTok: number;
  /** Output, including thinking tokens where the provider bills them as output */
  outputPerMTok: number;
  effectiveFrom: string; // YYYY-MM-DD
  effectiveUntil: string | null;
  docsDate: string;
  note: string;
}

export const PRICE_TABLE: readonly PriceEntry[] = [
  {
    modelId: 'gemini-3.5-flash-lite',
    inputPerMTok: 0.3,
    outputPerMTok: 2.5,
    effectiveFrom: '2026-01-01',
    effectiveUntil: null,
    docsDate: '2026-12-09',
    note: 'Paid tier; output includes thinking',
  },
  {
    modelId: 'gemini-3.8-flash',
    inputPerMTok: 0.75,
    outputPerMTok: 3.75,
    effectiveFrom: '2026-01-01',
    effectiveUntil: '2026-12-31',
    docsDate: '2026-12-09',
    note: 'Paid tier; output includes thinking',
  },
  {
    modelId: 'gemini-3.8-flash',
    inputPerMTok: 1.5,
    outputPerMTok: 7.5,
    effectiveFrom: '2027-01-01',
    effectiveUntil: null,
    docsDate: '2026-12-09',
    note: 'Announced price from 2027-01-01',
  },
  {
    modelId: 'claude-haiku-5-5',
    inputPerMTok: 0.1,
    outputPerMTok: 0.5,
    effectiveFrom: '2026-01-01',
    effectiveUntil: null,
    docsDate: '2026-12-09',
    note: 'Prompts up to 100k tokens',
  },
];

export function priceFor(modelId: string, onDate: string): PriceEntry | null {
  return (
    PRICE_TABLE.find(
      (p) =>
        p.modelId === modelId &&
        p.effectiveFrom <= onDate &&
        (p.effectiveUntil === null || onDate <= p.effectiveUntil),
    ) ?? null
  );
}

/** Thinking tokens are billed as output; null usage counts as unknown, not zero */
export function costUsd(
  price: PriceEntry,
  usage: { inputTokens: number | null; outputTokens: number | null; thinkingTokens: number | null },
): number | null {
  if (usage.inputTokens === null || usage.outputTokens === null) return null;
  const output = usage.outputTokens + (usage.thinkingTokens ?? 0);
  return (usage.inputTokens * price.inputPerMTok + output * price.outputPerMTok) / 1_000_000;
}
