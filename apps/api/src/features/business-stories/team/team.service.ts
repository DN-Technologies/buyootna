import {
  BadRequestException,
  ForbiddenException,
  HttpException,
  HttpStatus,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import type { BusinessRole, Prisma } from '@prisma/client';
import { NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { BUSINESS_STORIES_FLAG } from '../business-stories.flag';
import type { ChangeRoleDto, InviteMemberDto } from './dto/team.dto';
import {
  BSTORIES_TEAM_FLAG,
  localPhone,
  maskedPhone,
  ROLE_CAN,
  TEAM_LIMITS,
  TEAM_TEXT,
  type TeamAction,
} from './team.rules';

/** Who is acting for a business, resolved from the database per request. */
export interface BusinessActor {
  businessId: string;
  ownerUserId: string;
  memberId: string;
  userId: string;
  role: BusinessRole;
}

export interface TeamMemberView {
  id: string;
  role: BusinessRole;
  status: 'INVITED' | 'ACTIVE';
  // Only once they've accepted; a pending invite shows the masked number
  name: string | null;
  phone: string;
  joinedAt: string | null;
  storiesPublished: number;
}

export interface TeamView {
  members: TeamMemberView[];
  events: {
    action: string;
    role: BusinessRole | null;
    memberId: string;
    // «أنت» or the member's name (once they joined), else null
    byOwner: boolean;
    createdAt: string;
  }[];
}

export interface MembershipView {
  id: string;
  status: 'INVITED' | 'ACTIVE';
  role: BusinessRole;
  business: {
    id: string;
    type: 'COMPANY' | 'OFFICE';
    name: string;
    logoUrl: string | null;
  };
}

const BUSINESS_SELECT = {
  id: true,
  type: true,
  userId: true,
  companyData: { select: { name: true, logoUrl: true } },
  officeData: { select: { name: true, logoUrl: true } },
} satisfies Prisma.IdentitySelect;

type BusinessRow = Prisma.IdentityGetPayload<{
  select: typeof BUSINESS_SELECT;
}>;

const businessName = (b: BusinessRow) =>
  b.companyData?.name ?? b.officeData?.name ?? '';

const nameOf = (u: {
  identities: {
    individualData: { name: string | null } | null;
  }[];
}) =>
  u.identities.find((i) => i.individualData?.name)?.individualData?.name ??
  null;

/**
 * Business Stories F1 «فريق العمل» (docs/business-stories/f1-security-review.md).
 * The owner (the account owning the business persona, acting on it)
 * invites, changes roles and removes; members accept, decline or leave;
 * `actor` is the check every team request goes through.
 */
@Injectable()
export class TeamService {
  // Every invite attempt, with or without an account, per business (this
  // API instance); the database count below covers real invites across
  // instances
  private readonly attempts = new Map<string, number[]>();

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  // ── The owner ────────────────────────────────────────────────────────

  async team(owner: RequestUser): Promise<TeamView> {
    const businessId = this.ownedBusiness(owner);
    const [members, events] = await Promise.all([
      this.prisma.businessMember.findMany({
        where: { businessIdentityId: businessId, status: { not: 'REMOVED' } },
        orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
        select: {
          id: true,
          role: true,
          status: true,
          invitedPhone: true,
          joinedAt: true,
          userId: true,
          user: {
            select: {
              identities: {
                where: { type: 'INDIVIDUAL' },
                select: { individualData: { select: { name: true } } },
              },
            },
          },
        },
      }),
      this.prisma.businessMemberEvent.findMany({
        where: { businessIdentityId: businessId },
        orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
        take: TEAM_LIMITS.events,
        select: {
          action: true,
          role: true,
          memberId: true,
          actorUserId: true,
          createdAt: true,
        },
      }),
    ]);
    const published = members.length
      ? await this.prisma.story.groupBy({
          by: ['publishedByUserId'],
          where: {
            identityId: businessId,
            publishedByUserId: { in: members.map((m) => m.userId) },
            publishedAt: { not: null },
          },
          _count: { _all: true },
        })
      : [];
    return {
      members: members.map((m) => ({
        id: m.id,
        role: m.role,
        status: m.status as 'INVITED' | 'ACTIVE',
        name: m.status === 'ACTIVE' ? nameOf(m.user) : null,
        phone: m.invitedPhone,
        joinedAt: m.joinedAt?.toISOString() ?? null,
        storiesPublished:
          published.find((p) => p.publishedByUserId === m.userId)?._count
            ._all ?? 0,
      })),
      events: events.map((e) => ({
        action: e.action,
        role: e.role,
        memberId: e.memberId,
        byOwner: e.actorUserId === owner.userId,
        createdAt: e.createdAt.toISOString(),
      })),
    };
  }

  /**
   * The same answer whether or not the number has an account (no account
   * discovery); only a real account gets a row and a notice.
   */
  async invite(
    owner: RequestUser,
    dto: InviteMemberDto,
    now = new Date(),
  ): Promise<{ sent: true }> {
    const businessId = this.ownedBusiness(owner);
    const local = localPhone(dto.phone);
    if (!local) throw new BadRequestException(TEAM_TEXT.invalidPhone);
    const since = now.getTime() - 3600_000;
    const tries = (this.attempts.get(businessId) ?? []).filter(
      (at) => at > since,
    );
    if (tries.length >= TEAM_LIMITS.invitesPerHour) this.tooManyInvites();
    tries.push(now.getTime());
    this.attempts.set(businessId, tries);
    const recent = await this.prisma.businessMemberEvent.count({
      where: {
        businessIdentityId: businessId,
        action: 'INVITED',
        createdAt: { gt: new Date(since) },
      },
    });
    if (recent >= TEAM_LIMITS.invitesPerHour) this.tooManyInvites();
    const invitee = await this.prisma.user.findFirst({
      where: {
        phone: { in: [local, `965${local}`, `+965${local}`] },
        isDisabled: false,
        isBlocked: false,
      },
      select: { id: true },
    });
    if (invitee?.id === owner.userId) {
      throw new BadRequestException(TEAM_TEXT.self);
    }
    if (!invitee) return { sent: true };

    const member = await this.prisma
      .$transaction(async (tx) => {
        const existing = await tx.businessMember.findUnique({
          where: {
            businessIdentityId_userId: {
              businessIdentityId: businessId,
              userId: invitee.id,
            },
          },
          select: { id: true, status: true },
        });
        // Already in the team (or invited): nothing changes
        if (existing && existing.status !== 'REMOVED') return null;
        const size = await tx.businessMember.count({
          where: { businessIdentityId: businessId, status: { not: 'REMOVED' } },
        });
        if (size >= TEAM_LIMITS.maxMembers) {
          throw new BadRequestException(TEAM_TEXT.tooMany);
        }
        const data = {
          role: dto.role,
          status: 'INVITED' as const,
          invitedPhone: maskedPhone(local),
          invitedByUserId: owner.userId,
          joinedAt: null,
        };
        const row = existing
          ? await tx.businessMember.update({
              where: { id: existing.id },
              data,
              select: { id: true },
            })
          : await tx.businessMember.create({
              data: {
                ...data,
                businessIdentityId: businessId,
                userId: invitee.id,
              },
              select: { id: true },
            });
        await tx.businessMemberEvent.create({
          data: {
            memberId: row.id,
            businessIdentityId: businessId,
            actorUserId: owner.userId,
            action: 'INVITED',
            role: dto.role,
          },
        });
        return row;
      })
      // The same person invited twice at once: the unique index keeps one
      .catch((error: unknown) => {
        if ((error as { code?: string })?.code === 'P2002') return null;
        throw error;
      });
    if (member) await this.tellInvitee(invitee.id, businessId, member.id);
    return { sent: true };
  }

  async changeRole(
    owner: RequestUser,
    memberId: string,
    dto: ChangeRoleDto,
  ): Promise<TeamView> {
    const businessId = this.ownedBusiness(owner);
    const member = await this.ownMember(businessId, memberId);
    if (member.role !== dto.role) {
      await this.prisma.$transaction([
        this.prisma.businessMember.update({
          where: { id: member.id },
          data: { role: dto.role },
        }),
        this.prisma.businessMemberEvent.create({
          data: {
            memberId: member.id,
            businessIdentityId: businessId,
            actorUserId: owner.userId,
            action: 'ROLE_CHANGED',
            role: dto.role,
          },
        }),
      ]);
    }
    return this.team(owner);
  }

  /** Immediate: the next request of theirs is refused. */
  async remove(owner: RequestUser, memberId: string): Promise<TeamView> {
    const businessId = this.ownedBusiness(owner);
    const member = await this.ownMember(businessId, memberId);
    await this.end(member.id, businessId, owner.userId, 'REMOVED');
    return this.team(owner);
  }

  // ── The member ───────────────────────────────────────────────────────

  async memberships(user: RequestUser): Promise<MembershipView[]> {
    const rows = await this.prisma.businessMember.findMany({
      where: { userId: user.userId, status: { in: ['INVITED', 'ACTIVE'] } },
      orderBy: [{ createdAt: 'desc' }, { id: 'asc' }],
      select: {
        id: true,
        status: true,
        role: true,
        business: { select: BUSINESS_SELECT },
      },
    });
    return rows
      .filter(
        (r) => r.business.type === 'COMPANY' || r.business.type === 'OFFICE',
      )
      .map((r) => ({
        id: r.id,
        status: r.status as 'INVITED' | 'ACTIVE',
        role: r.role,
        business: {
          id: r.business.id,
          type: r.business.type as 'COMPANY' | 'OFFICE',
          name: businessName(r.business),
          logoUrl:
            r.business.companyData?.logoUrl ??
            r.business.officeData?.logoUrl ??
            null,
        },
      }));
  }

  async accept(user: RequestUser, id: string, now = new Date()) {
    const row = await this.ownInvite(user, id, 'INVITED');
    const moved = await this.prisma.businessMember.updateMany({
      where: { id, status: 'INVITED' },
      data: { status: 'ACTIVE', joinedAt: now },
    });
    if (moved.count) {
      await this.prisma.businessMemberEvent.create({
        data: {
          memberId: id,
          businessIdentityId: row.businessIdentityId,
          actorUserId: user.userId,
          action: 'ACCEPTED',
          role: row.role,
        },
      });
    }
    return this.memberships(user);
  }

  async decline(user: RequestUser, id: string) {
    const row = await this.ownInvite(user, id, 'INVITED');
    await this.end(id, row.businessIdentityId, user.userId, 'DECLINED');
    return this.memberships(user);
  }

  async leave(user: RequestUser, id: string) {
    const row = await this.ownInvite(user, id, 'ACTIVE');
    await this.end(id, row.businessIdentityId, user.userId, 'LEFT');
    return this.memberships(user);
  }

  /**
   * The check behind every team request (security review §3): an ACTIVE
   * membership of this user, a company or office whose owner's account is
   * usable and has both flags, and a role that may do `action`. Anything
   * missing is a 404 (the business isn't revealed); a role that can't is
   * a 403.
   */
  async actor(
    user: RequestUser,
    businessId: string,
    action: TeamAction,
  ): Promise<BusinessActor> {
    const member = await this.prisma.businessMember.findUnique({
      where: {
        businessIdentityId_userId: {
          businessIdentityId: businessId,
          userId: user.userId,
        },
      },
      select: {
        id: true,
        role: true,
        status: true,
        business: {
          select: {
            type: true,
            userId: true,
            user: { select: { isDisabled: true, isBlocked: true } },
          },
        },
      },
    });
    const business = member?.business;
    if (
      !member ||
      member.status !== 'ACTIVE' ||
      !business ||
      (business.type !== 'COMPANY' && business.type !== 'OFFICE') ||
      business.user.isDisabled ||
      business.user.isBlocked ||
      business.userId === user.userId
    ) {
      throw new NotFoundException();
    }
    const [storiesOn, teamOn] = await Promise.all([
      this.flags.isEnabled(BUSINESS_STORIES_FLAG, business.userId),
      this.flags.isEnabled(BSTORIES_TEAM_FLAG, business.userId),
    ]);
    if (!storiesOn || !teamOn) throw new NotFoundException();
    if (!ROLE_CAN[member.role].includes(action)) {
      throw new ForbiddenException(TEAM_TEXT.forbidden);
    }
    return {
      businessId,
      ownerUserId: business.userId,
      memberId: member.id,
      userId: user.userId,
      role: member.role,
    };
  }

  // ── Helpers ──────────────────────────────────────────────────────────

  private tooManyInvites(): never {
    throw new HttpException(
      {
        statusCode: 429,
        message: TEAM_TEXT.tooManyInvites,
        code: 'TEAM_INVITES',
      },
      HttpStatus.TOO_MANY_REQUESTS,
    );
  }

  /** The owner's own business persona; anything else may not manage a team. */
  private ownedBusiness(owner: RequestUser): string {
    if (owner.identityType !== 'COMPANY' && owner.identityType !== 'OFFICE') {
      throw new ForbiddenException(TEAM_TEXT.ownerOnly);
    }
    return owner.identityId;
  }

  private async ownMember(businessId: string, memberId: string) {
    const member = await this.prisma.businessMember.findFirst({
      where: {
        id: memberId,
        businessIdentityId: businessId,
        status: { not: 'REMOVED' },
      },
      select: { id: true, role: true },
    });
    if (!member) throw new NotFoundException(TEAM_TEXT.memberNotFound);
    return member;
  }

  private async ownInvite(
    user: RequestUser,
    id: string,
    status: 'INVITED' | 'ACTIVE',
  ) {
    const row = await this.prisma.businessMember.findFirst({
      where: { id, userId: user.userId, status },
      select: { businessIdentityId: true, role: true },
    });
    if (!row) throw new NotFoundException(TEAM_TEXT.inviteNotFound);
    return row;
  }

  private async end(
    memberId: string,
    businessId: string,
    actorUserId: string,
    action: 'REMOVED' | 'DECLINED' | 'LEFT',
  ) {
    await this.prisma.$transaction([
      this.prisma.businessMember.update({
        where: { id: memberId },
        data: { status: 'REMOVED' },
      }),
      this.prisma.businessMemberEvent.create({
        data: { memberId, businessIdentityId: businessId, actorUserId, action },
      }),
    ]);
  }

  private async tellInvitee(
    userId: string,
    businessId: string,
    memberId: string,
  ) {
    const business = await this.prisma.identity.findUnique({
      where: { id: businessId },
      select: BUSINESS_SELECT,
    });
    const name = business ? businessName(business) : '';
    const notice = {
      title: TEAM_TEXT.inviteTitle,
      body: `دعاك «${name}» لتنشر قصصه`,
    };
    const route = '/stories/memberships';
    await this.notifications.create({
      userId,
      type: NotificationType.TEAM_INVITE,
      ...notice,
      data: { route, memberId },
    });
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      { ...notice, data: { type: NotificationType.TEAM_INVITE, route } },
    );
  }
}
