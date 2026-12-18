import { BadRequestException } from '@nestjs/common';

import {
  MAX_CONDITIONS,
  parseSegmentRules,
  storedRules,
} from '../segments/segment-rules';

const L1 = '33333333-3333-4333-8333-333333333333';

describe('parseSegmentRules (A2)', () => {
  it('keeps each known field in its own shape, without repeats', () => {
    expect(
      parseSegmentRules({
        op: 'ALL',
        conditions: [
          { field: 'intent', value: 'SALE' },
          { field: 'category', values: ['APARTMENT', 'APARTMENT'] },
          { field: 'governorate', values: ['farwaniya'] },
          { field: 'budget', min: 200000, max: 350000 },
          { field: 'rooms', min: 3 },
          { field: 'status', values: ['FEATURED'] },
          { field: 'list', listIds: [L1] },
          { field: 'engaged', days: 30 },
          { field: 'leadStatus', values: ['INTERESTED'] },
        ],
      }),
    ).toEqual({
      op: 'ALL',
      conditions: [
        { field: 'intent', value: 'SALE' },
        { field: 'category', values: ['APARTMENT'] },
        { field: 'governorate', values: ['farwaniya'] },
        { field: 'budget', min: 200000, max: 350000 },
        { field: 'rooms', min: 3, max: null },
        { field: 'status', values: ['FEATURED'] },
        { field: 'list', listIds: [L1] },
        { field: 'engaged', days: 30 },
        { field: 'leadStatus', values: ['INTERESTED'] },
      ],
    });
  });

  it('drops anything extra a condition carries', () => {
    const rules = parseSegmentRules({
      op: 'ANY',
      conditions: [
        { field: 'intent', value: 'RENT', sql: '1=1; DROP TABLE x' },
      ],
    });
    expect(rules.conditions[0]).toEqual({ field: 'intent', value: 'RENT' });
  });

  it.each([
    ['no op', { conditions: [{ field: 'intent', value: 'SALE' }] }],
    ['no conditions', { op: 'ALL', conditions: [] }],
    [
      'too many conditions',
      {
        op: 'ALL',
        conditions: Array(MAX_CONDITIONS + 1).fill({
          field: 'intent',
          value: 'SALE',
        }),
      },
    ],
    [
      'an unknown field',
      { op: 'ALL', conditions: [{ field: 'email', values: ['x'] }] },
    ],
    [
      'an unknown intent',
      { op: 'ALL', conditions: [{ field: 'intent', value: 'AUCTION' }] },
    ],
    [
      'an unknown category',
      { op: 'ALL', conditions: [{ field: 'category', values: ['CASTLE'] }] },
    ],
    ['an empty budget', { op: 'ALL', conditions: [{ field: 'budget' }] }],
    [
      'a budget upside down',
      { op: 'ALL', conditions: [{ field: 'budget', min: 9, max: 1 }] },
    ],
    [
      'a negative room count',
      { op: 'ALL', conditions: [{ field: 'rooms', min: -1 }] },
    ],
    [
      'a list that is not an id',
      { op: 'ALL', conditions: [{ field: 'list', listIds: ["' OR 1=1"] }] },
    ],
    ['other days', { op: 'ALL', conditions: [{ field: 'engaged', days: 3 }] }],
    ['a string as rules', '{"op":"ALL"}'],
  ])('refuses %s', (_, input) => {
    expect(() => parseSegmentRules(input)).toThrow(BadRequestException);
  });

  it('a stored row that no longer parses reads as no rules', () => {
    expect(
      storedRules({ op: 'ALL', conditions: [{ field: 'gone' }] }),
    ).toBeNull();
  });
});
