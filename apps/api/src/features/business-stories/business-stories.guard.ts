import {
  CanActivate,
  ExecutionContext,
  Injectable,
  NotFoundException,
} from '@nestjs/common';

import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { FeatureFlagsService } from '../feature-flags/feature-flags.service';
import { BUSINESS_STORIES_FLAG } from './business-stories.flag';

function callerOf(context: ExecutionContext): RequestUser | undefined {
  return context.switchToHttp().getRequest<{ user?: RequestUser }>().user;
}

/**
 * Every Business Stories route: 404 unless the `business-stories` flag is
 * on for the caller (as reels does), so nothing new is reachable in
 * production while the flag is off. Put it after AuthGuard('jwt').
 */
@Injectable()
export class BusinessStoriesGuard implements CanActivate {
  constructor(private readonly flags: FeatureFlagsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = callerOf(context);
    if (
      user &&
      (await this.flags.isEnabled(BUSINESS_STORIES_FLAG, user.userId))
    ) {
      return true;
    }
    throw new NotFoundException();
  }
}

/**
 * «قائمة العملاء» is a company feature; offices get it with Business
 * Stories (decision 4). A company always passes, as before; an office only
 * while the flag is on for it. Anyone else goes on to the service, which
 * answers 404 as it always did.
 */
@Injectable()
export class ClientBookGuard implements CanActivate {
  constructor(private readonly flags: FeatureFlagsService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const user = callerOf(context);
    if (user?.identityType !== 'OFFICE') return true;
    if (await this.flags.isEnabled(BUSINESS_STORIES_FLAG, user.userId)) {
      return true;
    }
    throw new NotFoundException('الملف الشخصي للشركة غير موجود');
  }
}
