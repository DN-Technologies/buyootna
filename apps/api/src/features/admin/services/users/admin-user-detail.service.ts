import { Injectable, NotFoundException } from '@nestjs/common';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { IdentityStatsService } from '../../../../core/trust-signals/identity-stats.service';
import { accountStatus as accountState } from '../../../auth/account-status.util';
import { findDeletedAds } from '../moderation/ad-deletion.rules';
import { findAdminHides } from '../moderation/ad-hide.rules';

/**
 * A user's page: the account, each persona with its stats and ads (with
 * who hid an ad and the ads an admin deleted), and the last sign-in.
 */
@Injectable()
export class AdminUserDetailService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identityStats: IdentityStatsService,
  ) {}

  async getUserById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      include: {
        // The admin page's identity switcher, in the order the app's default
        // persona is picked (findDefaultPersonaId)
        identities: {
          orderBy: [{ createdAt: 'asc' }, { id: 'asc' }],
          include: {
            individualData: true,
            companyData: true,
            officeData: true,
            properties: {
              orderBy: { createdAt: 'desc' },
              include: {
                _count: { select: { favorites: true, conversations: true } },
              },
            },
            _count: { select: { companyServices: true } },
          },
        },
        activePlan: true,
      },
    });

    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    const hiddenIds = user.identities.flatMap((i) =>
      i.properties.filter((p) => p.isHidden).map((p) => p.id),
    );
    const [stats, sessions, deletedAds, hides] = await Promise.all([
      this.identityStats.getStats(user.identities.map((i) => i.id)),
      this.prisma.session.aggregate({
        where: { userId: id },
        _max: { createdAt: true, lastActive: true },
      }),
      findDeletedAds(
        this.prisma,
        user.identities.map((i) => i.id),
      ),
      findAdminHides(this.prisma, hiddenIds),
    ]);

    const { password: _password, identities, ...rest } = user;
    return {
      ...rest,
      accountState: accountState(user),
      // The newest sign-in and the newest request from any device
      lastLoginAt: sessions._max.createdAt?.toISOString() ?? null,
      lastActiveAt: sessions._max.lastActive?.toISOString() ?? null,
      identities: identities.map(({ _count, properties, ...identity }) => ({
        ...identity,
        stats: stats.get(identity.id) ?? null,
        servicesCount: _count.companyServices,
        properties: [
          ...properties.map(({ _count: counts, ...property }) => ({
            ...property,
            // Who hid it, when and why (Figma 5634:111577)
            ...(property.isHidden && hides.has(property.id)
              ? { hiding: hides.get(property.id) }
              : {}),
            savesCount: counts.favorites,
            // Chats opened about the ad
            contactsCount: counts.conversations,
          })),
          // Ads an admin deleted, as they were (D34)
          ...(deletedAds.get(identity.id) ?? []),
        ],
      })),
    };
  }
}
