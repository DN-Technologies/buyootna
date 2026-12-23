import { ForbiddenException, NotFoundException } from '@nestjs/common';

import type { PrismaService } from '../../../core/prisma/prisma.service';
import type { PushService } from '../../../core/push/push.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import type { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import type { NotificationsService } from '../../notifications/notifications.service';
import type { StoriesService } from '../../stories/stories.service';
import { callArg } from '../../stories/tests/test-utils';
import { TeamStoriesService } from '../team/team-stories.service';
import { localPhone, maskedPhone, ROLE_CAN } from '../team/team.rules';
import { TeamService } from '../team/team.service';

const BIZ = '11111111-1111-4111-8111-111111111111';
const MEMBER_ID = '22222222-2222-4222-8222-222222222222';
const STORY = '33333333-3333-4333-8333-333333333333';
const NOW = new Date('2026-12-24T10:00:00.000Z');

const user = (over: Partial<RequestUser> = {}): RequestUser =>
  ({
    userId: 'u-member',
    identityId: 'member-individual',
    identityType: 'INDIVIDUAL',
    ...over,
  }) as RequestUser;
const owner = user({
  userId: 'u-owner',
  identityId: BIZ,
  identityType: 'OFFICE',
});

const membership = (over: Record<string, unknown> = {}) => ({
  id: MEMBER_ID,
  role: 'MANAGER',
  status: 'ACTIVE',
  business: {
    type: 'OFFICE',
    userId: 'u-owner',
    user: { isDisabled: false, isBlocked: false },
  },
  ...over,
});

function setup() {
  const prisma = {
    $transaction: jest.fn(),
    businessMember: {
      findUnique: jest.fn().mockResolvedValue(membership()),
      findFirst: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn().mockResolvedValue({ id: MEMBER_ID }),
      update: jest.fn().mockResolvedValue({ id: MEMBER_ID }),
      updateMany: jest.fn().mockResolvedValue({ count: 1 }),
    },
    businessMemberEvent: {
      count: jest.fn().mockResolvedValue(0),
      create: jest.fn(),
      findMany: jest.fn().mockResolvedValue([]),
    },
    user: { findFirst: jest.fn() },
    identity: {
      findUnique: jest.fn().mockResolvedValue({
        officeData: { name: 'مكتب النخبة', logoUrl: null },
      }),
    },
    session: { findMany: jest.fn().mockResolvedValue([{ pushToken: 'tok' }]) },
    story: {
      findFirst: jest.fn().mockResolvedValue({ id: STORY }),
      findMany: jest.fn().mockResolvedValue([]),
      updateMany: jest.fn(),
      groupBy: jest.fn().mockResolvedValue([]),
    },
  };
  prisma.$transaction.mockImplementation((arg: unknown) =>
    typeof arg === 'function'
      ? (arg as (tx: typeof prisma) => unknown)(prisma)
      : Promise.all(arg as unknown[]),
  );
  const flags = { isEnabled: jest.fn().mockResolvedValue(true) };
  const notifications = { create: jest.fn() };
  const push = { sendToTokens: jest.fn() };
  const team = new TeamService(
    prisma as unknown as PrismaService,
    flags as unknown as FeatureFlagsService,
    notifications as unknown as NotificationsService,
    push as unknown as PushService,
  );
  const stories = {
    createSlots: jest.fn().mockResolvedValue([{ storyId: STORY }]),
    publish: jest.fn().mockResolvedValue({ id: STORY }),
    remove: jest.fn(),
  };
  const teamStories = new TeamStoriesService(
    prisma as unknown as PrismaService,
    stories as unknown as StoriesService,
    team,
  );
  return { prisma, flags, notifications, push, team, stories, teamStories };
}

describe('F1: who acts for a business (the check on every team request)', () => {
  it('an active manager of an approved-able business with both flags: allowed', async () => {
    const { team, flags } = setup();
    await expect(team.actor(user(), BIZ, 'publish')).resolves.toMatchObject({
      businessId: BIZ,
      ownerUserId: 'u-owner',
      role: 'MANAGER',
    });
    // Both flags, for the owner too
    expect(flags.isEnabled).toHaveBeenCalledWith('business-stories', 'u-owner');
    expect(flags.isEnabled).toHaveBeenCalledWith('bstories-team', 'u-owner');
  });

  it.each([
    ['no membership', null],
    ['only invited', membership({ status: 'INVITED' })],
    ['removed (cut on the next request)', membership({ status: 'REMOVED' })],
    [
      'an individual persona',
      membership({
        business: { ...membership().business, type: 'INDIVIDUAL' },
      }),
    ],
    [
      "the owner's account disabled",
      membership({
        business: {
          ...membership().business,
          user: { isDisabled: true, isBlocked: false },
        },
      }),
    ],
    [
      "the owner's account blocked",
      membership({
        business: {
          ...membership().business,
          user: { isDisabled: false, isBlocked: true },
        },
      }),
    ],
    [
      'the owner as a "member" of their own business',
      membership({
        business: { ...membership().business, userId: 'u-member' },
      }),
    ],
  ])('%s: 404 (the business is not revealed)', async (_, row) => {
    const { team, prisma } = setup();
    prisma.businessMember.findUnique.mockResolvedValue(row);
    await expect(team.actor(user(), BIZ, 'publish')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('a flag off for the owner: 404', async () => {
    const { team, flags } = setup();
    flags.isEnabled.mockImplementation((key: string) =>
      Promise.resolve(key !== 'bstories-team'),
    );
    await expect(team.actor(user(), BIZ, 'publish')).rejects.toThrow(
      NotFoundException,
    );
  });

  it('the role matrix: an editor may only list (F2 adds drafts)', async () => {
    expect(ROLE_CAN).toEqual({
      MANAGER: ['upload', 'publish', 'deleteOwn', 'listOwn'],
      EDITOR: ['listOwn'],
    });
    const { team, prisma } = setup();
    prisma.businessMember.findUnique.mockResolvedValue(
      membership({ role: 'EDITOR' }),
    );
    for (const action of ['upload', 'publish', 'deleteOwn'] as const) {
      await expect(team.actor(user(), BIZ, action)).rejects.toThrow(
        ForbiddenException,
      );
    }
    await expect(team.actor(user(), BIZ, 'listOwn')).resolves.toBeDefined();
  });

  it('looked up by the business named in the path and the signed-in account only', async () => {
    const { team, prisma } = setup();
    await team.actor(user(), BIZ, 'listOwn');
    expect(
      callArg<{ where: object }>(prisma.businessMember.findUnique).where,
    ).toEqual({
      businessIdentityId_userId: {
        businessIdentityId: BIZ,
        userId: 'u-member',
      },
    });
  });
});

describe('F1: a manager posting for the business', () => {
  it('upload: the business story, tagged with the member (their own pending slot)', async () => {
    const { teamStories, stories } = setup();
    const body = {
      mediaType: 'IMAGE',
      contentType: 'image/jpeg',
      sizeBytes: 100,
    };
    await teamStories.upload(user(), BIZ, body as never, NOW);
    expect(stories.createSlots).toHaveBeenCalledWith(
      BIZ,
      [body],
      NOW,
      undefined,
      'u-member',
    );
  });

  it('publish: only their own upload, only caption and listing, then marked as theirs', async () => {
    const { teamStories, stories, prisma } = setup();
    await teamStories.publish(
      user(),
      BIZ,
      STORY,
      { caption: 'جديد', propertyId: 'p1' },
      NOW,
    );
    expect(callArg<{ where: object }>(prisma.story.findFirst).where).toEqual({
      id: STORY,
      identityId: BIZ,
      createdByUserId: 'u-member',
    });
    expect(stories.publish).toHaveBeenCalledWith(
      STORY,
      BIZ,
      { caption: 'جديد', propertyId: 'p1' },
      NOW,
    );
    expect(prisma.story.updateMany).toHaveBeenCalledWith({
      where: { id: STORY, publishedByUserId: null },
      data: { publishedByUserId: 'u-member' },
    });
  });

  it("another member's (or the owner's) upload: 404, nothing published", async () => {
    const { teamStories, stories, prisma } = setup();
    prisma.story.findFirst.mockResolvedValue(null);
    await expect(
      teamStories.publish(user(), BIZ, STORY, {}, NOW),
    ).rejects.toThrow(NotFoundException);
    await expect(teamStories.remove(user(), BIZ, STORY, NOW)).rejects.toThrow(
      NotFoundException,
    );
    expect(stories.publish).not.toHaveBeenCalled();
    expect(stories.remove).not.toHaveBeenCalled();
  });

  it('a removed member: refused before anything is read or written', async () => {
    const { teamStories, stories, prisma } = setup();
    prisma.businessMember.findUnique.mockResolvedValue(
      membership({ status: 'REMOVED' }),
    );
    await expect(
      teamStories.upload(user(), BIZ, {} as never, NOW),
    ).rejects.toThrow(NotFoundException);
    expect(stories.createSlots).not.toHaveBeenCalled();
  });
});

describe('F1: the owner manages the team', () => {
  it('only on its own company or office persona', async () => {
    const { team } = setup();
    await expect(team.team(user())).rejects.toThrow(ForbiddenException);
    await expect(
      team.invite(user(), { phone: '99998888', role: 'EDITOR' }),
    ).rejects.toThrow(ForbiddenException);
  });

  it('an invite: the same answer with or without an account; only a real one gets a row and a notice', async () => {
    const { team, prisma, notifications, push } = setup();
    prisma.user.findFirst.mockResolvedValueOnce(null);
    const none = await team.invite(
      owner,
      { phone: '99998888', role: 'EDITOR' },
      NOW,
    );
    expect(prisma.businessMember.create).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();

    prisma.user.findFirst.mockResolvedValueOnce({ id: 'u-new' });
    prisma.businessMember.findUnique.mockResolvedValueOnce(null);
    const some = await team.invite(
      owner,
      { phone: '+965 9999 8888', role: 'EDITOR' },
      NOW,
    );
    expect(some).toEqual(none);
    expect(
      callArg<{ data: Record<string, unknown> }>(prisma.businessMember.create)
        .data,
    ).toMatchObject({
      businessIdentityId: BIZ,
      userId: 'u-new',
      role: 'EDITOR',
      status: 'INVITED',
      invitedPhone: '+965 •••• 88',
      invitedByUserId: 'u-owner',
    });
    expect(prisma.businessMemberEvent.create).toHaveBeenCalledWith({
      data: expect.objectContaining({
        action: 'INVITED',
        actorUserId: 'u-owner',
        role: 'EDITOR',
      }) as unknown,
    });
    expect(notifications.create).toHaveBeenCalledWith(
      expect.objectContaining({
        userId: 'u-new',
        type: 'TEAM_INVITE',
        title: 'دعوة إلى فريق عمل',
        body: 'دعاك «مكتب النخبة» لتنشر قصصه',
      }),
    );
    expect(push.sendToTokens).toHaveBeenCalled();
  });

  it('own number, a bad number, too many invites, a full team', async () => {
    const { team, prisma } = setup();
    prisma.user.findFirst.mockResolvedValueOnce({ id: 'u-owner' });
    await expect(
      team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW),
    ).rejects.toThrow('حسابك');
    await expect(
      team.invite(owner, { phone: '1234', role: 'EDITOR' }, NOW),
    ).rejects.toThrow('رقم الهاتف');
    prisma.businessMemberEvent.count.mockResolvedValueOnce(10);
    await expect(
      team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW),
    ).rejects.toThrow('بعد ساعة');
    prisma.user.findFirst.mockResolvedValueOnce({ id: 'u-new' });
    prisma.businessMember.findUnique.mockResolvedValueOnce(null);
    prisma.businessMember.count.mockResolvedValueOnce(10);
    await expect(
      team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW),
    ).rejects.toThrow('10 أعضاء');
  });

  it('every attempt counts toward 10 an hour, with or without an account', async () => {
    const { team, prisma } = setup();
    prisma.user.findFirst.mockResolvedValue(null);
    for (let i = 0; i < 10; i += 1) {
      await team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW);
    }
    await expect(
      team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW),
    ).rejects.toThrow('بعد ساعة');
    // An hour later it's open again
    await expect(
      team.invite(
        owner,
        { phone: '99998888', role: 'EDITOR' },
        new Date(NOW.getTime() + 3601_000),
      ),
    ).resolves.toEqual({ sent: true });
  });

  it('the same person invited twice at once: one row, no error', async () => {
    const { team, prisma, notifications } = setup();
    prisma.user.findFirst.mockResolvedValueOnce({ id: 'u-new' });
    prisma.$transaction.mockRejectedValueOnce(
      Object.assign(new Error('unique'), { code: 'P2002' }),
    );
    await expect(
      team.invite(owner, { phone: '99998888', role: 'EDITOR' }, NOW),
    ).resolves.toEqual({ sent: true });
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('someone already in the team: nothing changes, no notice', async () => {
    const { team, prisma, notifications } = setup();
    prisma.user.findFirst.mockResolvedValueOnce({ id: 'u-member' });
    prisma.businessMember.findUnique.mockResolvedValueOnce({
      id: MEMBER_ID,
      status: 'ACTIVE',
    });
    await team.invite(owner, { phone: '99998888', role: 'MANAGER' }, NOW);
    expect(prisma.businessMember.update).not.toHaveBeenCalled();
    expect(notifications.create).not.toHaveBeenCalled();
  });

  it('remove and role change: its own members only, each logged', async () => {
    const { team, prisma } = setup();
    prisma.businessMember.findFirst.mockResolvedValue({
      id: MEMBER_ID,
      role: 'EDITOR',
    });
    await team.remove(owner, MEMBER_ID);
    expect(
      callArg<{ where: object }>(prisma.businessMember.findFirst).where,
    ).toEqual({
      id: MEMBER_ID,
      businessIdentityId: BIZ,
      status: { not: 'REMOVED' },
    });
    expect(prisma.businessMember.update).toHaveBeenCalledWith({
      where: { id: MEMBER_ID },
      data: { status: 'REMOVED' },
    });
    expect(prisma.businessMemberEvent.create).toHaveBeenCalledWith({
      data: {
        memberId: MEMBER_ID,
        businessIdentityId: BIZ,
        actorUserId: 'u-owner',
        action: 'REMOVED',
      },
    });
    await team.changeRole(owner, MEMBER_ID, { role: 'MANAGER' });
    expect(prisma.businessMemberEvent.create).toHaveBeenLastCalledWith({
      data: expect.objectContaining({
        action: 'ROLE_CHANGED',
        role: 'MANAGER',
      }) as unknown,
    });
    prisma.businessMember.findFirst.mockResolvedValue(null);
    await expect(team.remove(owner, MEMBER_ID)).rejects.toThrow(
      NotFoundException,
    );
  });

  it("the list: a pending invite shows the masked number, not the person's name", async () => {
    const { team, prisma } = setup();
    prisma.businessMember.findMany.mockResolvedValue([
      {
        id: 'm1',
        role: 'EDITOR',
        status: 'INVITED',
        invitedPhone: '+965 •••• 88',
        joinedAt: null,
        userId: 'u1',
        user: { identities: [{ individualData: { name: 'سارة' } }] },
      },
      {
        id: 'm2',
        role: 'MANAGER',
        status: 'ACTIVE',
        invitedPhone: '+965 •••• 11',
        joinedAt: NOW,
        userId: 'u2',
        user: { identities: [{ individualData: { name: 'أحمد' } }] },
      },
    ]);
    prisma.story.groupBy.mockResolvedValue([
      { publishedByUserId: 'u2', _count: { _all: 4 } },
    ]);
    const view = await team.team(owner);
    expect(
      view.members.map((m) => [m.name, m.phone, m.storiesPublished]),
    ).toEqual([
      [null, '+965 •••• 88', 0],
      ['أحمد', '+965 •••• 11', 4],
    ]);
  });
});

describe('F1: the member', () => {
  it('accepts, declines or leaves their own invites only', async () => {
    const { team, prisma } = setup();
    prisma.businessMember.findFirst.mockResolvedValue({
      businessIdentityId: BIZ,
      role: 'EDITOR',
    });
    await team.accept(user(), MEMBER_ID, NOW);
    expect(
      callArg<{ where: object }>(prisma.businessMember.findFirst).where,
    ).toEqual({
      id: MEMBER_ID,
      userId: 'u-member',
      status: 'INVITED',
    });
    expect(prisma.businessMember.updateMany).toHaveBeenCalledWith({
      where: { id: MEMBER_ID, status: 'INVITED' },
      data: { status: 'ACTIVE', joinedAt: NOW },
    });
    prisma.businessMember.findFirst.mockResolvedValue(null);
    await expect(team.decline(user(), MEMBER_ID)).rejects.toThrow(
      NotFoundException,
    );
    await expect(team.leave(user(), MEMBER_ID)).rejects.toThrow(
      NotFoundException,
    );
  });
});

describe('F1: phone numbers', () => {
  it('Kuwait mobiles only; masked to the last two digits', () => {
    expect(localPhone('+965 9999-8888')).toBe('99998888');
    expect(localPhone('96555556666')).toBe('55556666');
    expect(localPhone('12345678')).toBeNull();
    expect(maskedPhone('99998888')).toBe('+965 •••• 88');
  });
});
