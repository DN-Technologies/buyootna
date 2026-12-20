import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service';
import { INDIVIDUAL_PROVIDERS_FLAG } from './providers.flag';

/**
 * Every providers route: 404 unless the `individual-providers` flag is on
 * for the caller, so nothing new is reachable in production while it is
 * off. Put it after AuthGuard('jwt').
 */
@Injectable()
export class ProvidersGuard implements CanActivate {
  constructor(private readonly flags: FeatureFlagsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = context
      .switchToHttp()
      .getRequest<{ user?: RequestUser }>().user;
    if (
      user &&
      (await this.flags.isEnabled(INDIVIDUAL_PROVIDERS_FLAG, user.userId))
    ) {
      return true;
    }
    throw new NotFoundException();
  }
}
