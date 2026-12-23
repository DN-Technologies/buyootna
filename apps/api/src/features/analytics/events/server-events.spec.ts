import { of, lastValueFrom, throwError } from 'rxjs';
import { Reflector } from '@nestjs/core';
import { checkEvent, checkProps } from './analytics-catalogue';
import {
  SERVER_EVENTS,
  SERVER_EVENT_NAMES,
  searchTerm,
  upperCode,
} from './server-events-catalogue';
import { ServerEventsService, eventIdOf } from './server-events.service';
import { FeatureUsedInterceptor, TracksFeature } from './tracks-feature';

const UUID =
  /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/;
const ID = '0b0e7a52-6f0e-4c62-9d53-0c7f3c1f6c11';

interface Row {
  eventId: string;
  name: string;
  anonId: string | null;
  userId: string | null;
  props: Record<string, unknown>;
}

function make(on: (userId: string | null) => boolean = () => true) {
  const rows: Row[] = [];
  const createMany = jest.fn(({ data }: { data: Row[] }) => {
    for (const r of data)
      if (!rows.some((x) => x.eventId === r.eventId)) rows.push(r);
    return Promise.resolve({ count: data.length });
  });
  const prisma = { analyticsEvent: { createMany } };
  const flags = {
    isEnabled: jest.fn((_key: string, userId: string | null) =>
      Promise.resolve(on(userId)),
    ),
  };
  const service = new ServerEventsService(prisma as never, flags as never);
  return { service, rows, createMany, flags };
}

describe('server events catalogue', () => {
  it('the app cannot send a server event', () => {
    for (const name of SERVER_EVENT_NAMES)
      expect(checkEvent(name, {})).toEqual({
        ok: false,
        reason: 'unknown_event',
      });
  });

  it('keeps a search term short, lower-cased and free of personal data', () => {
    expect(searchTerm('  Villa   SALMIYA ')).toBe('villa salmiya');
    expect(searchTerm('شقة 3 غرف')).toBe('شقة 3 غرف');
    expect(searchTerm('x'.repeat(200))).toHaveLength(60);
    // A phone number, in either numerals, an email, nothing
    expect(searchTerm('call 99887766')).toBeUndefined();
    expect(searchTerm('٩٩٨٨٧٧٦٦')).toBeUndefined();
    expect(searchTerm('someone@example.com')).toBeUndefined();
    expect(searchTerm('   ')).toBeUndefined();
    expect(searchTerm(undefined)).toBeUndefined();
  });

  it('refuses a term that slipped past the cleaning, and unknown props', () => {
    const base = { surface: 'global', hasQuery: true, resultCount: 0 };
    expect(checkProps(SERVER_EVENTS.search_performed, base).ok).toBe(true);
    expect(
      checkProps(SERVER_EVENTS.search_performed, { ...base, term: 'a@b.c' }).ok,
    ).toBe(false);
    expect(
      checkProps(SERVER_EVENTS.search_performed, {
        ...base,
        term: 'x'.repeat(61),
      }).ok,
    ).toBe(false);
    expect(
      checkProps(SERVER_EVENTS.listing_viewed, {
        propertyId: ID,
        title: 'شقة للبيع',
      }).ok,
    ).toBe(false);
  });

  it('push types become upper-snake codes', () => {
    expect(upperCode('chat-message')).toBe('CHAT_MESSAGE');
    expect(upperCode(undefined)).toBe('PUSH');
  });

  it('the same text gives the same event id, a valid UUID', () => {
    expect(eventIdOf('a')).toBe(eventIdOf('a'));
    expect(eventIdOf('a')).not.toBe(eventIdOf('b'));
    expect(eventIdOf('a')).toMatch(UUID);
  });
});

describe('ServerEventsService', () => {
  it('stores an event with no anonId, for the account concerned', async () => {
    const { service, rows } = make();
    service.record('listing_viewed', { propertyId: ID }, { userId: 'u1' });
    await service.settled();
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatchObject({
      name: 'listing_viewed',
      anonId: null,
      userId: 'u1',
      props: { propertyId: ID },
    });
    expect(rows[0].eventId).toMatch(UUID);
  });

  it('stores nothing while the flag is off for that account', async () => {
    const { service, rows, createMany } = make((u) => u === 'tester');
    service.record('listing_viewed', { propertyId: ID }, { userId: 'u1' });
    service.record('push_sent', { type: 'PUSH', count: 3 });
    service.record('listing_viewed', { propertyId: ID }, { userId: 'tester' });
    await service.settled();
    expect(rows.map((r) => r.userId)).toEqual(['tester']);
    expect(createMany).toHaveBeenCalledTimes(1);
  });

  it('stores once per key per Kuwait day, and again the next day', async () => {
    const { service, rows, createMany } = make();
    const at = (iso: string) => ({ onceKey: 'i1|p1', now: new Date(iso) });
    const view = (iso: string) =>
      service.record('listing_viewed', { propertyId: ID }, {}, at(iso));
    view('2026-12-24T08:00:00Z');
    view('2026-12-24T19:00:00Z');
    await service.settled();
    expect(rows).toHaveLength(1);
    // The repeat cost no query
    expect(createMany).toHaveBeenCalledTimes(1);
    // 21:30 UTC is the next day in Kuwait
    view('2026-12-24T21:30:00Z');
    await service.settled();
    expect(rows).toHaveLength(2);
  });

  it('a bad property is refused and nothing is written', async () => {
    const { service, rows } = make();
    service.record('listing_viewed', { propertyId: 'not-an-id' });
    service.record('feature_used', { feature: 'something_else' });
    await service.settled();
    expect(rows).toHaveLength(0);
  });

  it('never throws, even when the database does', async () => {
    const { service, createMany } = make();
    createMany.mockRejectedValueOnce(new Error('db down'));
    expect(() =>
      service.record('push_sent', { type: 'PUSH', count: 1 }),
    ).not.toThrow();
    await expect(service.settled()).resolves.toBeUndefined();
  });
});

describe('FeatureUsedInterceptor', () => {
  class Routes {
    @TracksFeature('segment')
    static tracked(this: void) {}
    static plain(this: void) {}
  }
  const user = { userId: 'u1', identityId: 'i1', identityType: 'COMPANY' };
  const context = (handler: () => void, withUser = true) =>
    ({
      getHandler: () => handler,
      getType: () => 'http',
      switchToHttp: () => ({
        getRequest: () => (withUser ? { user } : {}),
      }),
    }) as never;
  const setup = () => {
    const record = jest.fn();
    const interceptor = new FeatureUsedInterceptor(new Reflector(), {
      record,
    } as never);
    return { record, interceptor };
  };
  const routes = Routes;

  it('records feature_used after a successful call, once per persona and tool', async () => {
    const { record, interceptor } = setup();
    await lastValueFrom(
      interceptor.intercept(context(routes.tracked), { handle: () => of(1) }),
    );
    expect(record).toHaveBeenCalledWith(
      'feature_used',
      { feature: 'segment' },
      user,
      { onceKey: 'i1|segment' },
    );
  });

  it('records nothing for a failed call, an unmarked route or a guest', async () => {
    const { record, interceptor } = setup();
    await expect(
      lastValueFrom(
        interceptor.intercept(context(routes.tracked), {
          handle: () => throwError(() => new Error('no')),
        }),
      ),
    ).rejects.toThrow('no');
    await lastValueFrom(
      interceptor.intercept(context(routes.plain), { handle: () => of(1) }),
    );
    await lastValueFrom(
      interceptor.intercept(context(routes.tracked, false), {
        handle: () => of(1),
      }),
    );
    expect(record).not.toHaveBeenCalled();
  });
});
