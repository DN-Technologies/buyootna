import { BadRequestException } from '@nestjs/common';

import {
  chaptersOf,
  forVideoMs,
  normalizeChapters,
  TOUR_LIMITS,
} from '../tours/tour.rules';

describe('«جولة فيديو» chapters (B4)', () => {
  it('none: no tour', () => {
    expect(normalizeChapters(undefined, 'VIDEO')).toBeNull();
    expect(normalizeChapters([], 'IMAGE')).toBeNull();
  });

  it('sorts by time and trims the labels', () => {
    expect(
      normalizeChapters(
        [
          { atMs: 20000, label: ' المطبخ' },
          { atMs: 0, label: 'المدخل ' },
        ],
        'VIDEO',
      ),
    ).toEqual([
      { atMs: 0, label: 'المدخل' },
      { atMs: 20000, label: 'المطبخ' },
    ]);
  });

  it('refuses a photo, too many, a bad label or time, or rooms too close', () => {
    const one = [{ atMs: 0, label: 'الصالة' }];
    expect(() => normalizeChapters(one, 'IMAGE')).toThrow(BadRequestException);
    const many = Array.from(
      { length: TOUR_LIMITS.maxChapters + 1 },
      (_, i) => ({
        atMs: i * 2000,
        label: `غرفة ${i}`,
      }),
    );
    expect(() => normalizeChapters(many, 'VIDEO')).toThrow('12');
    expect(() =>
      normalizeChapters([{ atMs: 0, label: '   ' }], 'VIDEO'),
    ).toThrow(BadRequestException);
    expect(() =>
      normalizeChapters([{ atMs: 0, label: 'أ'.repeat(21) }], 'VIDEO'),
    ).toThrow(BadRequestException);
    expect(() =>
      normalizeChapters([{ atMs: 1.5, label: 'أ' }], 'VIDEO'),
    ).toThrow(BadRequestException);
    expect(() =>
      normalizeChapters([{ atMs: -1, label: 'أ' }], 'VIDEO'),
    ).toThrow(BadRequestException);
    expect(() =>
      normalizeChapters(
        [
          { atMs: 3000, label: 'أ' },
          { atMs: 3999, label: 'ب' },
        ],
        'VIDEO',
      ),
    ).toThrow(BadRequestException);
  });

  it('twelve rooms of twenty letters pass', () => {
    const twelve = Array.from({ length: 12 }, (_, i) => ({
      atMs: i * 1000,
      label: 'ب'.repeat(20),
    }));
    expect(normalizeChapters(twelve, 'VIDEO')).toHaveLength(12);
  });

  it('drops the rooms past the end of the video; without its length keeps all', () => {
    const rooms = [
      { atMs: 0, label: 'أ' },
      { atMs: 30000, label: 'ب' },
    ];
    expect(forVideoMs(rooms, 30000)).toEqual([{ atMs: 0, label: 'أ' }]);
    expect(forVideoMs([{ atMs: 31000, label: 'ب' }], 30000)).toBeNull();
    expect(forVideoMs(rooms, null)).toEqual(rooms);
    expect(forVideoMs(null, 30000)).toBeNull();
  });

  it('reads back only well-formed chapters', () => {
    expect(chaptersOf([{ atMs: 0, label: 'أ' }, { atMs: 'x' }, null])).toEqual([
      { atMs: 0, label: 'أ' },
    ]);
    expect(chaptersOf('x')).toEqual([]);
  });
});
