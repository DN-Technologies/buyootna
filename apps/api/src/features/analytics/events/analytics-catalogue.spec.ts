import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { ANALYTICS_EVENT_NAMES, checkEvent } from './analytics-catalogue';
import {
  addMonths,
  partitionName,
  partitionPlan,
  partitionsToDrop,
} from './analytics-partitions.service';

const ID = '3f2b8c1e-4a5d-4e6f-9a7b-1c2d3e4f5a6b';

describe('analytics catalogue', () => {
  it('keeps the properties an event allows', () => {
    expect(
      checkEvent('listing_contact_tapped', {
        propertyId: ID.toUpperCase(),
        channel: 'whatsapp',
      }),
    ).toEqual({
      ok: true,
      props: { propertyId: ID, channel: 'whatsapp' },
    });
    expect(
      checkEvent('checkout_started', { product: 'package', amount: 12.34567 }),
    ).toEqual({
      ok: true,
      props: { product: 'package', amount: 12.346 },
    });
    expect(
      checkEvent('screen_viewed', { screen: '/(tabs)/properties/[id]' }),
    ).toMatchObject({ ok: true });
  });

  it('refuses unknown events and unknown, missing or wrong properties', () => {
    expect(checkEvent('message_sent', {})).toEqual({
      ok: false,
      reason: 'unknown_event',
    });
    expect(checkEvent('app_opened', {})).toEqual({
      ok: false,
      reason: 'missing_prop:coldStart',
    });
    expect(checkEvent('app_opened', { coldStart: 'yes' })).toEqual({
      ok: false,
      reason: 'bad_prop:coldStart',
    });
    expect(checkEvent('listing_shared', { propertyId: ID, note: 'x' })).toEqual(
      { ok: false, reason: 'unknown_prop:note' },
    );
    expect(checkEvent('app_opened', [true])).toEqual({
      ok: false,
      reason: 'bad_props',
    });
  });

  it('lets no free text through: names, phones, emails or messages', () => {
    for (const text of [
      'أحمد علي',
      '+96599990000',
      'a@b.com',
      'hello there',
      '/chat/hello there',
    ]) {
      expect(checkEvent('screen_viewed', { screen: text }).ok).toBe(false);
      expect(
        checkEvent('notification_opened', { type: text, from: 'push' }).ok,
      ).toBe(false);
    }
    expect(checkEvent('listing_shared', { propertyId: 'not-an-id' }).ok).toBe(
      false,
    );
    expect(
      checkEvent('screen_viewed', { screen: `/${'a'.repeat(200)}` }).ok,
    ).toBe(false);
  });

  it("matches the app's copy of the event names", () => {
    const app = join(
      __dirname,
      '../../../../../mobile/src/shared/analytics/catalogue.ts',
    );
    if (!existsSync(app)) return; // the app side ships in its own PR
    const names = [
      ...readFileSync(app, 'utf8').matchAll(/^\s+([a-z_]+): \{/gm),
    ].map((m) => m[1]);
    expect(names.sort()).toEqual([...ANALYTICS_EVENT_NAMES].sort());
  });
});

describe('analytics partitions', () => {
  it('counts months across years', () => {
    expect(addMonths(2026, 12, 1)).toEqual({ y: 2027, m: 1 });
    expect(addMonths(2026, 1, -13)).toEqual({ y: 2024, m: 12 });
    expect(partitionName(2027, 3)).toBe('AnalyticsEvent_p2027_03');
  });

  it('makes this Kuwait month and the next two, and keeps 13 months back', () => {
    // 21:30 UTC on 31 Dec is already January in Kuwait
    const plan = partitionPlan(new Date('2026-12-31T21:30:00Z'));
    expect(plan.make).toEqual([
      { y: 2027, m: 1 },
      { y: 2027, m: 2 },
      { y: 2027, m: 3 },
    ]);
    expect(plan.keepFrom).toEqual({ y: 2025, m: 12 });
  });

  it('drops only whole months before the first one kept, never the default', () => {
    expect(
      partitionsToDrop(
        [
          'AnalyticsEvent_default',
          'AnalyticsEvent_p2025_11',
          'AnalyticsEvent_p2025_12',
          'AnalyticsEvent_p2027_01',
          'Other_p2020_01',
        ],
        { y: 2025, m: 12 },
      ),
    ).toEqual(['AnalyticsEvent_p2025_11']);
  });
});
