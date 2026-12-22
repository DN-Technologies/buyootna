import type { MyCompanyService } from '@/shared/api/company.service';
import { t } from '@/shared/i18n';

/** What a sub-service is called: its own title for "اخرى". */
export const serviceName = (service: MyCompanyService) =>
  service.title || service.type;

/** «3 خدمات نشطة 2 خدمات مخفية» under the collapsed list. */
export function servicesSummary(services: { isHidden?: boolean }[]): string {
  const hidden = services.filter((s) => s.isHidden).length;
  const active = services.length - hidden;
  return hidden
    ? `${t('companyApp.services.activeCount', { count: active })} ${t('companyApp.services.hiddenCount', { count: hidden })}`
    : t('companyApp.services.activeCount', { count: active });
}
