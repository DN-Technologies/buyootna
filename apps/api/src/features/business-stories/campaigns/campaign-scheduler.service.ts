import { Injectable, Logger } from '@nestjs/common';
import { Cron, CronExpression } from '@nestjs/schedule';
import { type CampaignStatus, NotificationType } from '@prisma/client';

import { PrismaService } from '../../../core/prisma/prisma.service';
import { PushService } from '../../../core/push/push.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { NotificationsService } from '../../notifications/notifications.service';
import { BUSINESS_STORIES_FLAG } from '../business-stories.flag';
import { dueStatus } from './campaign-states';
import { moveCampaign } from './campaigns.service';

/** Campaigns moved in one run, at most (the rest go next minute). */
export const CAMPAIGN_BATCH = 100;

export const CAMPAIGN_NOTICE = {
  startedTitle: 'بدأت حملتك',
  endedTitle: 'انتهت حملتك',
  body: (name: string) => `«${name}»`,
};

export const campaignRoute = (id: string) => `/campaign/${id}`;

export interface CampaignTickResult {
  started: number;
  completed: number;
}

/**
 * Business Stories E3: every minute, campaigns whose dates have come move
 * on: SCHEDULED → ACTIVE at `startsAt`, ACTIVE or PAUSED → COMPLETED at
 * `endsAt`. Each move is conditional on the state read (moveCampaign), so
 * two instances never move one twice, and only the one that moved it
 * tells the business (CAMPAIGN_UPDATE, while the flag is on for it). With
 * no campaigns, one indexed query a minute that finds nothing.
 */
@Injectable()
export class CampaignSchedulerService {
  private readonly logger = new Logger(CampaignSchedulerService.name);
  private running = false;

  constructor(
    private readonly prisma: PrismaService,
    private readonly flags: FeatureFlagsService,
    private readonly notifications: NotificationsService,
    private readonly push: PushService,
  ) {}

  @Cron(CronExpression.EVERY_MINUTE)
  async tick(now = new Date()): Promise<CampaignTickResult> {
    const result: CampaignTickResult = { started: 0, completed: 0 };
    if (this.running) return result;
    this.running = true;
    try {
      const due = await this.prisma.campaign.findMany({
        where: {
          OR: [
            { status: 'SCHEDULED', startsAt: { lte: now } },
            { status: { in: ['ACTIVE', 'PAUSED'] }, endsAt: { lte: now } },
          ],
        },
        select: {
          id: true,
          name: true,
          status: true,
          startsAt: true,
          endsAt: true,
          businessIdentityId: true,
          business: { select: { userId: true } },
        },
        orderBy: { id: 'asc' },
        take: CAMPAIGN_BATCH,
      });
      for (const c of due) {
        const to = dueStatus(c, now);
        if (!to) continue;
        try {
          if (!(await moveCampaign(this.prisma, c.id, c.status, to, now))) {
            continue;
          }
          if (to === 'ACTIVE') result.started += 1;
          else result.completed += 1;
          await this.tell(c, to);
        } catch (error) {
          this.logger.error(`Campaign ${c.id}: move failed`, error as Error);
        }
      }
    } catch (error) {
      this.logger.error('Campaigns tick failed', error as Error);
    } finally {
      this.running = false;
    }
    if (result.started || result.completed) {
      this.logger.log(
        `Campaigns: ${result.started} started, ${result.completed} completed`,
      );
    }
    return result;
  }

  private async tell(
    c: {
      id: string;
      name: string;
      businessIdentityId: string;
      business: { userId: string };
    },
    to: CampaignStatus,
  ): Promise<void> {
    const userId = c.business.userId;
    if (!(await this.flags.isEnabled(BUSINESS_STORIES_FLAG, userId))) return;
    const type = NotificationType.CAMPAIGN_UPDATE;
    const notice = {
      title:
        to === 'ACTIVE'
          ? CAMPAIGN_NOTICE.startedTitle
          : CAMPAIGN_NOTICE.endedTitle,
      body: CAMPAIGN_NOTICE.body(c.name),
    };
    const route = campaignRoute(c.id);
    await this.notifications.create({
      userId,
      identityId: c.businessIdentityId,
      type,
      ...notice,
      data: { route, campaignId: c.id, status: to },
    });
    const sessions = await this.prisma.session.findMany({
      where: { userId, pushToken: { not: null } },
      select: { pushToken: true },
    });
    await this.push.sendToTokens(
      sessions.map((s) => s.pushToken).filter((t): t is string => !!t),
      {
        ...notice,
        // Opened as that company/office (openAsPersona)
        data: { type, route, identityId: c.businessIdentityId },
      },
    );
  }
}
