import {
  CallHandler,
  ExecutionContext,
  Injectable,
  NestInterceptor,
} from '@nestjs/common';
import type { Request } from 'express';
import { map, type Observable } from 'rxjs';

import { apiText } from './api-text';
import { requestLanguage } from './app-language';

/**
 * A successful answer's top-level `message` («تم حذف المشروع بنجاح») in the
 * request's language (X-App-Language). Only that field: data in the answer,
 * typed by people or stored, is never touched.
 */
@Injectable()
export class MessageLanguageInterceptor implements NestInterceptor {
  intercept(context: ExecutionContext, next: CallHandler): Observable<unknown> {
    if (context.getType() !== 'http') return next.handle();
    const request = context.switchToHttp().getRequest<Request>();
    if (requestLanguage(request.headers) !== 'en') return next.handle();
    return next.handle().pipe(
      map((body: unknown) => {
        if (
          !body ||
          typeof body !== 'object' ||
          Array.isArray(body) ||
          Object.getPrototypeOf(body) !== Object.prototype
        ) {
          return body;
        }
        const message = (body as { message?: unknown }).message;
        if (typeof message !== 'string') return body;
        return { ...body, message: apiText().toEnglish(message) };
      }),
    );
  }
}
