import { BadRequestException } from '@nestjs/common';
import {
  CompanyClientStatus,
  LeadStatus,
  PropertyCategory,
} from '@prisma/client';

/**
 * Business Stories A2 «شرائح ذكية»: the rules a segment is saved with. A
 * fixed set of fields, each with its own shape; nothing else is accepted
 * (parseSegmentRules), and nothing is ever turned into SQL text: rules are
 * matched in code over the business's own book (segment-matcher.ts).
 */
export const SEGMENT_INTENTS = ['SALE', 'RENT', 'EXCHANGE'] as const;
export type SegmentIntent = (typeof SEGMENT_INTENTS)[number];
export const ENGAGED_DAYS = [7, 30, 90] as const;
export const MAX_CONDITIONS = 10;
export const MAX_VALUES = 20;

export type SegmentCondition =
  // What the client wants: recorded by the business or shared (D1)
  | { field: 'intent'; value: SegmentIntent }
  | { field: 'category'; values: PropertyCategory[] }
  | { field: 'governorate'; values: string[] }
  | { field: 'budget'; min: number | null; max: number | null }
  | { field: 'rooms'; min: number | null; max: number | null }
  // The book and what they did
  | { field: 'status'; values: CompanyClientStatus[] }
  | { field: 'list'; listIds: string[] }
  | { field: 'engaged'; days: (typeof ENGAGED_DAYS)[number] }
  | { field: 'leadStatus'; values: LeadStatus[] };

export type SegmentField = SegmentCondition['field'];

/** The wanted-property fields, matched against one source at a time. */
export const PREFERENCE_FIELDS = new Set<SegmentField>([
  'intent',
  'category',
  'governorate',
  'budget',
  'rooms',
]);

export interface SegmentRules {
  // «كل الشروط» or «أي شرط»
  op: 'ALL' | 'ANY';
  conditions: SegmentCondition[];
}

const bad = (message = 'شروط الشريحة غير صالحة') =>
  new BadRequestException(message);

const isObject = (v: unknown): v is Record<string, unknown> =>
  typeof v === 'object' && v !== null && !Array.isArray(v);

function stringList(v: unknown, allowed?: readonly string[]): string[] {
  if (!Array.isArray(v) || v.length === 0 || v.length > MAX_VALUES) throw bad();
  const out = [...new Set(v)];
  for (const s of out) {
    if (typeof s !== 'string' || s.length === 0 || s.length > 40) throw bad();
    if (allowed && !allowed.includes(s)) throw bad();
  }
  return out as string[];
}

function bound(v: unknown, max: number): number | null {
  if (v === undefined || v === null) return null;
  if (typeof v !== 'number' || !Number.isFinite(v) || v < 0 || v > max) {
    throw bad();
  }
  return v;
}

function range(c: Record<string, unknown>, max: number) {
  const min = bound(c.min, max);
  const top = bound(c.max, max);
  if (min === null && top === null) throw bad();
  if (min !== null && top !== null && min > top) {
    throw bad('الحد الأدنى أكبر من الحد الأعلى');
  }
  return { min, max: top };
}

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

function condition(c: unknown): SegmentCondition {
  if (!isObject(c)) throw bad();
  switch (c.field) {
    case 'intent':
      if (!SEGMENT_INTENTS.includes(c.value as SegmentIntent)) throw bad();
      return { field: 'intent', value: c.value as SegmentIntent };
    case 'category':
      return {
        field: 'category',
        values: stringList(
          c.values,
          Object.values(PropertyCategory),
        ) as PropertyCategory[],
      };
    case 'governorate':
      return { field: 'governorate', values: stringList(c.values) };
    case 'budget':
      return { field: 'budget', ...range(c, 1e10) };
    case 'rooms':
      return { field: 'rooms', ...range(c, 50) };
    case 'status':
      return {
        field: 'status',
        values: stringList(
          c.values,
          Object.values(CompanyClientStatus),
        ) as CompanyClientStatus[],
      };
    case 'list': {
      const listIds = stringList(c.listIds);
      if (!listIds.every((id) => UUID.test(id))) throw bad();
      return { field: 'list', listIds };
    }
    case 'engaged':
      if (!ENGAGED_DAYS.includes(c.days as 7)) throw bad();
      return { field: 'engaged', days: c.days as 7 };
    case 'leadStatus':
      return {
        field: 'leadStatus',
        values: stringList(c.values, Object.values(LeadStatus)) as LeadStatus[],
      };
    default:
      throw bad();
  }
}

/** The only way rules get in: checked field by field, or 400. */
export function parseSegmentRules(input: unknown): SegmentRules {
  if (!isObject(input)) throw bad();
  if (input.op !== 'ALL' && input.op !== 'ANY') throw bad();
  if (
    !Array.isArray(input.conditions) ||
    input.conditions.length === 0 ||
    input.conditions.length > MAX_CONDITIONS
  ) {
    throw bad(`أضف من شرط إلى ${MAX_CONDITIONS} شروط`);
  }
  return { op: input.op, conditions: input.conditions.map(condition) };
}

/** Stored rules, read back; a row that no longer parses matches nobody. */
export function storedRules(json: unknown): SegmentRules | null {
  try {
    return parseSegmentRules(json);
  } catch {
    return null;
  }
}
