import {
  getNotificationRoute,
  opensAsPersona,
} from '@/features/individual/utils/notificationRoute';
import type { AppNotification } from '@/shared/api/notifications.service';

const notification = (overrides: Partial<AppNotification>): AppNotification => ({
  id: 'n1',
  userId: 'u1',
  type: 'ALERT_MATCH',
  title: 'تطابق جديد لتنبيهك',
  body: 'شقة للإيجار في السلام',
  identityId: null,
  isRead: false,
  createdAt: '2026-09-24T00:00:00.000Z',
  ...overrides,
});

describe('getNotificationRoute', () => {
  it('opens the matched listing for an alert match', () => {
    expect(
      getNotificationRoute(notification({ data: { propertyId: 'p1' } })),
    ).toBe('/property/p1');
  });

  it("opens the office's ads for ads about to end, as that office", () => {
    expect(getNotificationRoute(notification({ type: 'AD_EXPIRING' }))).toBe(
      '/(office)/office-properties',
    );
    expect(opensAsPersona('AD_EXPIRING')).toBe(true);
  });

  it('opens the story whose ad expired, as that business', () => {
    const route = '/stories/biz?source=archive&storyId=s1';
    const notice = notification({ type: 'STORY_LISTING_CLOSED', data: { route } });
    expect(getNotificationRoute(notice)).toBe(route);
    expect(opensAsPersona('STORY_LISTING_CLOSED')).toBe(true);
  });

  it('a scheduled story failed (F3): a new story, as that business', () => {
    const notice = notification({
      type: 'STORY_SCHEDULE_FAILED',
      data: { route: '/stories/new' },
    });
    expect(getNotificationRoute(notice)).toBe('/stories/new');
    expect(opensAsPersona('STORY_SCHEDULE_FAILED')).toBe(true);
  });

  it.each([
    ['their client page', '/company-client/c1'],
    ['what they shared, to add or ignore', '/shared-preferences/cust'],
  ])('a customer shared their searches: opens %s, as that business', (_, route) => {
    const notice = notification({ type: 'PREFERENCES_SHARED', data: { route } });
    expect(getNotificationRoute(notice)).toBe(route);
    expect(opensAsPersona('PREFERENCES_SHARED')).toBe(true);
  });

  it('opens the invoice a company sent, as the persona it is for', () => {
    expect(
      getNotificationRoute(
        notification({ type: 'SERVICE_INVOICE', data: { invoiceId: 'inv-1' } }),
      ),
    ).toBe('/service-invoices?invoiceId=inv-1');
    expect(
      getNotificationRoute(notification({ type: 'SERVICE_INVOICE', data: null })),
    ).toBe('/service-invoices');
    expect(opensAsPersona('SERVICE_INVOICE')).toBe(true);
  });

  it('opens nothing for an alert match without link data (older rows)', () => {
    expect(getNotificationRoute(notification({ data: null }))).toBeNull();
  });

  it("opens a request sent to the company on the company's side", () => {
    expect(
      getNotificationRoute(
        notification({
          type: 'REQUEST_RECEIVED',
          identityId: 'company-1',
          data: { requestId: 'r1' },
        }),
      ),
    ).toBe('/(company)/(requests)/r1');
  });

  it('opens nothing for other notification types', () => {
    expect(
      getNotificationRoute(
        notification({ type: 'IDENTITY_APPROVED', data: { propertyId: 'p1' } }),
      ),
    ).toBeNull();
  });

  it('opens Active Devices for a new-login security alert', () => {
    expect(
      getNotificationRoute(
        notification({ type: 'NEW_DEVICE_LOGIN', data: { sessionId: 's1' } }),
      ),
    ).toBe('/devices');
  });

  it("opens the request a company answered", () => {
    expect(
      getNotificationRoute(
        notification({ type: 'REQUEST_REPLY', data: { requestId: 'req-1' } }),
      ),
    ).toBe('/request-details/req-1');
  });

  // «طلب التوثيق»: tapping a notice used to do nothing
  describe('verification notices', () => {
    const typeOf = (id: string) =>
      ({ 'company-1': 'COMPANY', 'office-1': 'OFFICE', 'person-1': 'INDIVIDUAL' })[
        id
      ];

    it('open the screen the API names', () => {
      expect(
        getNotificationRoute(
          notification({
            type: 'IDENTITY_LICENSE_EXPIRING',
            identityId: 'company-1',
            data: { route: '/company-verification-submit?mode=renew' },
          }),
          typeOf,
        ),
      ).toBe('/company-verification-submit?mode=renew');
    });

    it.each([
      ['IDENTITY_APPROVED', 'company-1', '/company-more'],
      ['IDENTITY_REJECTED', 'company-1', '/company-verification'],
      ['IDENTITY_EDIT_REQUESTED', 'office-1', '/(office)/(more)/office-verification'],
      [
        'IDENTITY_LICENSE_EXPIRING',
        'office-1',
        '/(office)/(more)/office-verification-submit?mode=renew',
      ],
    ] as const)('older %s for %s opens %s', (type, identityId, route) => {
      expect(
        getNotificationRoute(notification({ type, identityId, data: null }), typeOf),
      ).toBe(route);
    });

    it("open nothing for a persona that isn't a company or office", () => {
      expect(
        getNotificationRoute(
          notification({ type: 'IDENTITY_APPROVED', identityId: 'person-1' }),
          typeOf,
        ),
      ).toBeNull();
    });
  });

  it('opens verification notices and requests as their persona', () => {
    expect(opensAsPersona('IDENTITY_REJECTED')).toBe(true);
    expect(opensAsPersona('REQUEST_RECEIVED')).toBe(true);
    expect(opensAsPersona('ALERT_MATCH')).toBe(false);
  });
});
