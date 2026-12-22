import { NotificationsController } from './notifications.controller';
import type { NotificationsService } from './notifications.service';
import type { BadgeService } from '../../core/push/badge.service';
import type { RequestUser } from '../auth/strategies/jwt.strategy';

// The list in the app's language (X-App-Language); stored rows stay Arabic
describe('NotificationsController.findAll language', () => {
  const rows = [
    {
      id: '1',
      title: 'تسجيل دخول من جهاز جديد',
      body: 'آيفون خالد · السالمية',
    },
    {
      id: '2',
      title: 'فاتورة خدمة جديدة',
      body: 'أصدرت مكتب المدار الفاتورة INV-2026-000024',
    },
  ];
  const service = { findAllForUser: jest.fn().mockResolvedValue(rows) };
  const controller = new NotificationsController(
    service as unknown as NotificationsService,
    {} as BadgeService,
  );
  const user = { userId: 'u1' } as RequestUser;

  it('reads in English for an English app', async () => {
    const list = await controller.findAll(user, { 'x-app-language': 'en' });
    expect(list.map((n) => [n.title, n.body])).toEqual([
      ['Login from a new device', 'آيفون خالد · السالمية'],
      ['New service invoice', 'مكتب المدار issued invoice INV-2026-000024'],
    ]);
  });

  it('is unchanged without the header', async () => {
    await expect(controller.findAll(user, {})).resolves.toBe(rows);
    await expect(
      controller.findAll(user, { 'accept-language': 'en' }),
    ).resolves.toBe(rows);
  });
});
