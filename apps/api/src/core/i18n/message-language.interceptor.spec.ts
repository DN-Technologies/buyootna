import type { CallHandler, ExecutionContext } from '@nestjs/common';
import { lastValueFrom, of } from 'rxjs';

import { MessageLanguageInterceptor } from './message-language.interceptor';

describe('MessageLanguageInterceptor', () => {
  const interceptor = new MessageLanguageInterceptor();
  const run = (body: unknown, headers: Record<string, string> = {}) => {
    const context = {
      getType: () => 'http',
      switchToHttp: () => ({ getRequest: () => ({ headers }) }),
    } as unknown as ExecutionContext;
    const next: CallHandler = { handle: () => of(body) };
    return lastValueFrom(interceptor.intercept(context, next));
  };

  it("puts a success message in the app's language", async () => {
    await expect(
      run(
        { message: 'تم حذف المشروع بنجاح', id: '1' },
        { 'x-app-language': 'en' },
      ),
    ).resolves.toEqual({ message: 'The project was deleted', id: '1' });
  });

  it('leaves Arabic requests, data and other answers alone', async () => {
    const body = { message: 'تم حذف المشروع بنجاح' };
    await expect(run(body)).resolves.toBe(body);
    await expect(run(body, { 'accept-language': 'en' })).resolves.toBe(body);
    const list = [{ message: 'تم حذف المشروع بنجاح' }];
    await expect(run(list, { 'x-app-language': 'en' })).resolves.toBe(list);
    // A nested message is data (a chat message, a review): never touched
    const nested = { data: { message: 'تم حذف المشروع بنجاح' } };
    await expect(run(nested, { 'x-app-language': 'en' })).resolves.toBe(nested);
    await expect(run('نص', { 'x-app-language': 'en' })).resolves.toBe('نص');
  });
});
