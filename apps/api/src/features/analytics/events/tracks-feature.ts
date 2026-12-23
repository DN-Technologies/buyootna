import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
  SetMetadata,
} from '@nestjs/common';
import { Reflector } from '@nestjs/core';
import { Observable, tap } from 'rxjs';
import { RequestUser } from '../../auth/strategies/jwt.strategy';
import { TrackedFeature } from './server-events-catalogue';
import { ServerEventsService } from './server-events.service';

const TRACKS_FEATURE = 'analytics:tracks-feature';

/**
 * On a controller method: a successful call counts as the persona using
 * this tool today (feature_used, once per persona per tool per Kuwait day).
 */
export const TracksFeature = (feature: TrackedFeature) =>
  SetMetadata(TRACKS_FEATURE, feature);

/** Writes feature_used after a successful call to a @TracksFeature route. */
@Injectable()
export class FeatureUsedInterceptor implements NestInterceptor {
  constructor(
    private readonly reflector: Reflector,
    private readonly events: ServerEventsService,
  ) {}

  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    const feature = this.reflector.get<TrackedFeature | undefined>(
      TRACKS_FEATURE,
      context.getHandler(),
    );
    if (!feature || context.getType() !== 'http') return next.handle();
    return next.handle().pipe(
      tap(() => {
        const user = context
          .switchToHttp()
          .getRequest<{ user?: RequestUser }>().user;
        if (!user?.identityId) return;
        this.events.record(
          'feature_used',
          { feature },
          {
            userId: user.userId,
            identityId: user.identityId,
            identityType: user.identityType,
          },
          { onceKey: `${user.identityId}|${feature}` },
        );
      }),
    );
  }
}
