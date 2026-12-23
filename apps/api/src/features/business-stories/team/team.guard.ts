import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { RequestUser } from '../../auth/strategies/jwt.strategy';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import { BSTORIES_TEAM_FLAG } from './team.rules';

/**
 * Every F1 route: 404 unless `bstories-team` is on for the caller (after
 * AuthGuard('jwt') and BusinessStoriesGuard). Acting for a business also
 * needs it on for the business's owner (TeamService.actor).
 */
@Injectable()
export class TeamGuard implements CanActivate {
  constructor(private readonly flags: FeatureFlagsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = context
      .switchToHttp()
      .getRequest<{ user?: RequestUser }>().user;
    if (user && (await this.flags.isEnabled(BSTORIES_TEAM_FLAG, user.userId))) {
      return true;
    }
    throw new NotFoundException();
  }
}
