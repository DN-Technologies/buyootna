import { InvoicesController } from './invoices.controller';
import type { InvoicesService } from './invoices.service';
import { runWithRequestId } from '../../core/observability/request-context';
import type { RequestUser } from '../auth/strategies/jwt.strategy';

describe('InvoicesController language', () => {
  const invoices = [
    { id: '1', planName: 'تمييز الإعلان' },
    { id: '2', planName: 'اشتراك الشركات' },
    { id: '3', planName: 'الذهبية' },
    { id: '4', planName: 'باقة كتبها المشرف' },
  ];
  const service = {
    findIdentityInvoices: jest.fn().mockResolvedValue(invoices),
  } as unknown as InvoicesService;
  const controller = new InvoicesController(service);
  const user = { identityId: 'identity-1' } as RequestUser;

  it('keeps the saved Arabic names for Arabic and older apps', async () => {
    await expect(controller.getInvoices(user)).resolves.toEqual(invoices);
  });

  it('gives English apps English plan names, else the saved name', async () => {
    const result = await runWithRequestId(
      'req-en',
      () => controller.getInvoices(user),
      { language: 'en' },
    );
    expect(result.map((i) => i.planName)).toEqual([
      'Featured ad',
      'Company subscription',
      'Gold',
      'باقة كتبها المشرف',
    ]);
  });
});
