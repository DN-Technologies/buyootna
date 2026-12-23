/**
 * «المحادثات» against a REAL Postgres with hand-counted conversations, and
 * the privacy rule: no message text ever leaves these endpoints. Gated
 * behind VERIFY_CONVERSATIONS_DB; THROWAWAY database only (it truncates):
 *
 *   VERIFY_CONVERSATIONS_DB=postgresql://postgres:test@127.0.0.1:55547/admconv \
 *     pnpm --filter api test -- --runTestsByPath src/features/admin/analytics/conversations/verify-conversations.db.spec.ts
 */
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { AdminConversationsService } from './admin-conversations.service';

const DB_URL = process.env.VERIFY_CONVERSATIONS_DB;
const describeIfDb = DB_URL ? describe : describe.skip;
jest.setTimeout(120_000);

const NOW = new Date('2026-12-22T12:00:00Z');
const RANGE = { from: '2026-12-01', to: '2026-12-22' };
const SECRET = 'سر خاص جداً 99887766';
const kuwaitAt = (day: string, hour: number) =>
  new Date(Date.parse(`${day}T00:00:00Z`) + (hour - 3) * 3600_000);
const plus = (d: Date, h: number) => new Date(d.getTime() + h * 3600_000);

describeIfDb('admin conversations (real Postgres)', () => {
  let prisma: PrismaService;
  const id: Record<string, string> = {};

  beforeAll(async () => {
    process.env.DATABASE_URL = DB_URL;
    prisma = new PrismaService();
    await prisma.$connect();
    await prisma.$executeRawUnsafe(
      `TRUNCATE "Conversation", "Property", "CompanyRequest", "Story", "Identity", "User" CASCADE`,
    );
    const persona = async (
      key: string,
      type: 'INDIVIDUAL' | 'COMPANY' | 'OFFICE',
      name: string,
      admin = false,
    ) => {
      const u = await prisma.user.create({
        data: {
          password: 'x',
          email: `${key}@t.local`,
          phone: `+9655000${key.length}${key}`,
          isAdmin: admin,
        },
      });
      const i = await prisma.identity.create({ data: { userId: u.id, type } });
      if (type === 'INDIVIDUAL')
        await prisma.$executeRaw`INSERT INTO "IndividualIdentityData" (id, "identityId", name, "updatedAt") VALUES (gen_random_uuid(), ${i.id}, ${name}, now())`;
      if (type === 'COMPANY')
        await prisma.$executeRaw`INSERT INTO "CompanyIdentityData" (id, "identityId", name, "updatedAt") VALUES (gen_random_uuid(), ${i.id}, ${name}, now())`;
      if (type === 'OFFICE')
        await prisma.$executeRaw`INSERT INTO "OfficeIdentityData" (id, "identityId", name, "updatedAt") VALUES (gen_random_uuid(), ${i.id}, ${name}, now())`;
      id[key] = i.id;
      return i.id;
    };
    const ind = await persona('ind', 'INDIVIDUAL', 'فرد');
    const co = await persona('co', 'COMPANY', 'شركة البناء');
    const of = await persona('of', 'OFFICE', 'مكتب العقار');
    const staff = await persona('staff', 'INDIVIDUAL', 'مشرف', true);

    const conv = async (
      at: Date,
      starter: string,
      others: string[],
      extra: object = {},
    ) => {
      const c = await prisma.conversation.create({
        data: {
          createdAt: at,
          startedByIdentityId: starter,
          ...extra,
          participants: {
            create: [starter, ...others].map((identityId) => ({ identityId })),
          },
        },
      });
      return c.id;
    };
    const msg = (
      conversationId: string,
      sender: string,
      at: Date,
      data: object = {},
    ) =>
      prisma.message.create({
        data: {
          conversationId,
          senderIdentityId: sender,
          createdAt: at,
          content: SECRET,
          ...data,
        },
      });

    // C1 listing: individual → office, answered after 2 h, then an accepted offer
    const property = await prisma.property.create({
      data: {
        referenceNumber: 1,
        type: 'SALE',
        category: 'COMMERCIAL',
        location: 'x',
        description: 'x',
        identityId: of,
      } as never,
    });
    const t1 = kuwaitAt('2026-12-05', 10);
    const c1 = await conv(t1, ind, [of], { propertyId: property.id });
    await msg(c1, ind, t1);
    await msg(c1, of, plus(t1, 2));
    const offer = await msg(c1, of, plus(t1, 3), { type: 'OFFER' });
    await prisma.chatProposal.create({
      data: {
        messageId: offer.id,
        kind: 'OFFER',
        status: 'ACCEPTED',
        amount: 100,
        note: SECRET,
        createdAt: plus(t1, 3),
      },
    });

    // C2 request: the company writes to the individual who asked (not counted for the company)
    const request = await prisma.companyRequest.create({
      data: {
        clientIdentityId: ind,
        title: SECRET,
        location: 'x',
        description: SECRET,
      } as never,
    });
    const t2 = kuwaitAt('2026-12-08', 9);
    const c2 = await conv(t2, co, [ind], { requestId: request.id });
    await msg(c2, co, t2);

    // C3 story reply: individual → company, answered after 30 h, then an appointment
    const story = await prisma.story.create({
      data: {
        identityId: co,
        mediaType: 'IMAGE',
        mediaKey: 'k1',
        mediaContentType: 'image/jpeg',
        mediaSizeBytes: 1,
        expiresAt: NOW,
      } as never,
    });
    const t3 = kuwaitAt('2026-12-10', 8);
    const c3 = await conv(t3, ind, [co]);
    await msg(c3, ind, t3, { storyId: story.id });
    await msg(c3, co, plus(t3, 30));
    const appt = await msg(c3, co, plus(t3, 31), { type: 'APPOINTMENT' });
    await prisma.chatProposal.create({
      data: {
        messageId: appt.id,
        kind: 'APPOINTMENT',
        scheduledAt: NOW,
        note: SECRET,
        createdAt: plus(t3, 31),
      },
    });

    // C4 direct: individual → company, never answered
    const t4 = kuwaitAt('2026-12-15', 20);
    const c4 = await conv(t4, ind, [co]);
    await msg(c4, ind, t4);

    // C5 an admin's conversation: left out
    const t5 = kuwaitAt('2026-12-16', 9);
    const c5 = await conv(t5, staff, [co]);
    await msg(c5, staff, t5);

    // C6 previous period: individual → office, unanswered
    const t6 = kuwaitAt('2026-11-20', 9);
    const c6 = await conv(t6, ind, [of]);
    await msg(c6, ind, t6);
    id.c4 = c4;
  });

  afterAll(async () => {
    await prisma?.$disconnect();
  });

  it('counts conversations by source, messages, proposals and business replies', async () => {
    const out = await new AdminConversationsService(prisma).overview(
      RANGE,
      NOW,
    );
    expect(out.started).toEqual({
      current: 4,
      previous: 1,
      changePct: 300,
      bySource: {
        current: { listing: 1, request: 1, story: 1, direct: 1 },
        previous: { listing: 0, request: 0, story: 0, direct: 1 },
      },
    });
    expect(out.messages).toEqual({ current: 8, previous: 1, changePct: 700 });
    expect(out.proposals).toEqual({
      offers: {
        current: { made: 1, accepted: 1 },
        previous: { made: 0, accepted: 0 },
      },
      appointments: {
        current: { made: 1, accepted: 0 },
        previous: { made: 0, accepted: 0 },
      },
    });
    expect(out.days).toHaveLength(22);
    expect(out.days.find((d) => d.day === '2026-12-05')).toMatchObject({
      listing: 1,
      messages: 3,
    });
    expect(out.businesses).toEqual([
      {
        identityId: id.co,
        userId: expect.any(String) as string,
        type: 'COMPANY',
        name: 'شركة البناء',
        received: 2,
        replied: 1,
        replyRate24h: 0,
        medianFirstReplyHours: 30,
        unanswered: 1,
      },
      {
        identityId: id.of,
        userId: expect.any(String) as string,
        type: 'OFFICE',
        name: 'مكتب العقار',
        received: 1,
        replied: 1,
        replyRate24h: 1,
        medianFirstReplyHours: 2,
        unanswered: 0,
      },
    ]);
    expect(JSON.stringify(out)).not.toContain(SECRET);
  });

  it('lists conversations with names and counts, never the messages or contacts', async () => {
    const service = new AdminConversationsService(prisma);
    const all = await service.list({});
    expect(all.meta.total).toBe(6);
    const text = JSON.stringify(all);
    expect(text).not.toContain(SECRET);
    expect(text).not.toContain('@t.local');
    expect(text).not.toContain('+9655000');

    const mine = await service.list({ identityId: id.co, limit: 2 });
    expect(mine.meta).toEqual({
      total: 4,
      currentPage: 1,
      limit: 2,
      totalPages: 2,
    });
    const c4 = (await service.list({ identityId: id.co })).data.find(
      (c) => c.id === id.c4,
    );
    expect(c4).toMatchObject({
      source: 'direct',
      messages: 1,
      attachments: 0,
      proposals: 0,
    });
    expect(c4?.participants.map((p) => p.name)).toEqual(['فرد', 'شركة البناء']);
  });
});
