import { INestApplication } from '@nestjs/common';
import request from 'supertest';
import type { App } from 'supertest/types';

import { PrismaService } from '../../src/core/prisma/prisma.service';
import { randomKuwaitPhone, TEST_NAME, TEST_PASSWORD } from '../utils/fixtures';
import { getMockOtpCode } from '../utils/otp';
import { createTestApp } from '../utils/test-app';
import { LoginResponseBody } from '../utils/types';

/**
 * «قائمة العملاء» + the reworked «اصدار فاتورة», end to end against a real
 * database (owner, Figma 11057-11191, decisions Q3-Q28).
 */
describe('Company clients and invoices (e2e)', () => {
  let app: INestApplication<App>;
  let prisma: PrismaService;
  let companyToken: string;
  let companyId: string;
  let clientToken: string;
  let clientId: string;

  const identityOf = (token: string) =>
    (JSON.parse(Buffer.from(token.split('.')[1], 'base64url').toString()) as { ident: string }).ident;

  async function registerAndLogin(): Promise<string> {
    const phone = randomKuwaitPhone();
    await request(app.getHttpServer())
      .post('/users/register/individual')
      .send({ name: TEST_NAME, identifier: phone, password: TEST_PASSWORD })
      .expect(201);
    const otp = getMockOtpCode(app, phone);
    const res = await request(app.getHttpServer())
      .post('/auth/register/verify-otp')
      .send({ phone, otp })
      .expect(201);
    return (res.body as LoginResponseBody).access_token;
  }

  const as = (token: string) => ({
    get: (url: string) => request(app.getHttpServer()).get(url).set('Authorization', `Bearer ${token}`),
    post: (url: string) => request(app.getHttpServer()).post(url).set('Authorization', `Bearer ${token}`),
    patch: (url: string) => request(app.getHttpServer()).patch(url).set('Authorization', `Bearer ${token}`),
    delete: (url: string) => request(app.getHttpServer()).delete(url).set('Authorization', `Bearer ${token}`),
  });

  const invoiceBody = {
    title: 'إعداد مخططات هندسية',
    issueDate: new Date().toISOString(),
    items: [{ name: 'إعداد المخطط المعماري', price: 600, qty: 1 }],
  };

  beforeAll(async () => {
    ({ app } = await createTestApp());
    prisma = app.get(PrismaService);

    companyToken = await registerAndLogin();
    companyId = identityOf(companyToken);
    clientToken = await registerAndLogin();
    clientId = identityOf(clientToken);

    // The owner's persona becomes an approved company on the 3-month plan
    await prisma.identity.update({ where: { id: companyId }, data: { type: 'COMPANY' } });
    await prisma.companyIdentityData.create({
      data: { identityId: companyId, name: 'المجد', status: 'APPROVED' },
    });
    const plan = await prisma.companyPlan.upsert({
      where: { slug: 'quarterly' },
      update: { smsInvoiceAllowance: 2 },
      create: { slug: 'quarterly', name: 'ثلاث شهور', durationMonths: 3, price: 29, features: [], smsInvoiceAllowance: 2 },
    });
    await prisma.companySubscription.create({
      data: {
        identityId: companyId,
        kind: 'PAID',
        companyPlanId: plan.id,
        startsAt: new Date(Date.now() - 86_400_000),
        endsAt: new Date(Date.now() + 30 * 86_400_000),
      },
    });
    // The client sent the company a request it accepted
    await prisma.companyRequest.create({
      data: {
        clientIdentityId: clientId,
        targetIdentityId: companyId,
        acceptedByIdentityId: companyId,
        status: 'ACCEPTED',
        title: 'تمديدات كهرباء',
        location: 'السالمية',
        description: 'x',
      },
    });
  }, 120_000);

  afterAll(async () => {
    await app.close();
  });

  it('only offers people it dealt with, then adds one («+»)', async () => {
    const res = await as(companyToken).get('/users/profile/clients/candidates').expect(200);
    const candidates = res.body as { identityId: string; inList: boolean; hasRequest: boolean }[];
    expect(candidates).toEqual([expect.objectContaining({ identityId: clientId, inList: false, hasRequest: true })]);

    await as(companyToken).post('/users/profile/clients').send({ identityId: companyId }).expect(400);
    const added = await as(companyToken).post('/users/profile/clients').send({ identityId: clientId }).expect(201);
    expect(added.body).toMatchObject({ clientIdentityId: clientId, status: 'ACTIVE', requestsCount: 1 });
    await as(companyToken).post('/users/profile/clients').send({ identityId: clientId }).expect(409);
  });

  it('lists with the four cards; pin, internal name and a note', async () => {
    const list = await as(companyToken).get('/users/profile/clients').expect(200);
    const body = list.body as { stats: Record<string, number>; items: { id: string }[] };
    expect(body.stats).toEqual({ total: 1, newThisMonth: 1, withActiveRequests: 1, external: 0 });
    const entryId = body.items[0].id;

    await as(companyToken)
      .patch(`/users/profile/clients/${entryId}`)
      .send({ internalName: 'محمد مشروع السالمية', color: '#D12121', pinned: true })
      .expect(200);
    await as(companyToken)
      .post(`/users/profile/clients/${entryId}/notes`)
      .send({ title: 'طلب جديد', body: 'مشروع آخر الشهر القادم' })
      .expect(201);

    const page = await as(companyToken).get(`/users/profile/clients/${entryId}`).expect(200);
    expect(page.body).toMatchObject({
      internalName: 'محمد مشروع السالمية',
      pinned: true,
      requests: [expect.objectContaining({ title: 'تمديدات كهرباء' })],
      notes: [expect.objectContaining({ title: 'طلب جديد' })],
    });

    // Private: the client can't see the company's list
    await as(clientToken).get('/users/profile/clients').expect(404);
  });

  it('invoices a listed app user with no request: it reaches their فواتير الخدمات', async () => {
    const list = await as(companyToken).get('/users/profile/clients').expect(200);
    const entryId = (list.body as { items: { id: string }[] }).items[0].id;
    const res = await as(companyToken)
      .post('/users/profile/invoices')
      .send({ ...invoiceBody, clientId: entryId, clientName: 'مؤسسة محمد' })
      .expect(201);
    const created = res.body as { invoice: { id: string; clientName: string; publicUrl: string | null } };
    expect(created.invoice).toMatchObject({ clientName: 'مؤسسة محمد', publicUrl: null });

    const received = await as(clientToken).get('/service-invoices').expect(200);
    expect((received.body as { id: string }[]).map((i) => i.id)).toContain(created.invoice.id);

    // «حذف» cancels: the client sees it «ملغاة»; the company's list drops it
    await as(companyToken).patch(`/users/profile/invoices/${created.invoice.id}/cancel`).expect(200);
    const after = await as(clientToken).get(`/service-invoices/${created.invoice.id}`).expect(200);
    expect(after.body).toMatchObject({ paymentStatus: 'CANCELLED' });
    const companyList = await as(companyToken).get('/users/profile/invoices').expect(200);
    expect((companyList.body as { id: string }[]).map((i) => i.id)).not.toContain(created.invoice.id);
  });

  it('an outside client: saved, sent by SMS from the allowance, opened by its private link', async () => {
    const before = await as(companyToken).get('/users/profile/sms-allowance').expect(200);
    expect(before.body).toMatchObject({ total: 2, used: 0, remaining: 2 });

    const res = await as(companyToken)
      .post('/users/profile/invoices')
      .send({
        ...invoiceBody,
        clientName: 'ابراهيم',
        clientPhone: '٩٩٨٨٧٧٦٦',
        saveToClients: true,
        send: { sms: true },
      })
      .expect(201);
    const body = res.body as {
      invoice: { publicUrl: string; clientPhone: string };
      sent: { sms: string; email: string };
    };
    expect(body.sent).toEqual({ email: 'skipped', sms: 'sent' });
    expect(body.invoice.clientPhone).toBe('99887766');
    expect(body.invoice.publicUrl).toMatch(/\/invoice\/[A-Za-z0-9_-]{32}$/);

    const after = await as(companyToken).get('/users/profile/sms-allowance').expect(200);
    expect(after.body).toMatchObject({ used: 1, remaining: 1 });

    const token = body.invoice.publicUrl.split('/').pop()!;
    const page = await request(app.getHttpServer()).get(`/public/invoices/${token}`).expect(200);
    expect(page.body).toMatchObject({ clientName: 'ابراهيم', total: 600 });
    expect(page.body).not.toHaveProperty('clientPhone');

    const list = await as(companyToken).get('/users/profile/clients?filter=external').expect(200);
    expect((list.body as { items: { name: string }[] }).items).toEqual([
      expect.objectContaining({ name: 'ابراهيم', isExternal: true }),
    ]);
  });
});
