import type { ClientRequest } from '@/shared/api/companyClients.service';
import { t } from '@/shared/i18n';

import { RequestCard } from '../components/ClientCards';
import Pills from '../components/Pills';
import ClientSection from './ClientSection';

export type RequestPill = 'PENDING' | 'RESPONDED' | 'ACCEPTED' | 'REJECTED';
const REQUEST_PILLS: { key: RequestPill; label: string }[] = [
  { key: 'PENDING', label: t('companyApp.status.pending') },
  { key: 'RESPONDED', label: t('companyApp.status.replied') },
  { key: 'ACCEPTED', label: t('companyApp.status.accepted') },
  { key: 'REJECTED', label: t('companyApp.status.rejected') },
];

/** «الطلبات», filtered by the pills (kept when switching tabs). */
export default function ClientRequestsSection({
  requests,
  pill,
  onPill,
  horizontal,
  onSeeAll,
  onOpen,
}: {
  requests: ClientRequest[];
  pill: RequestPill;
  onPill: (pill: RequestPill) => void;
  horizontal: boolean;
  onSeeAll: () => void;
  onOpen: (requestId: string) => void;
}) {
  return (
    <ClientSection
      testID="client-requests"
      title={t('companyApp.requests.title')}
      items={requests.filter((r) => r.status === pill)}
      keyOf={(r) => r.id}
      renderItem={(r, width) => (
        <RequestCard request={r} width={width} onPress={() => onOpen(r.id)} />
      )}
      emptyText={t('clients.noRequests')}
      horizontal={horizontal}
      cardWidth={285}
      onSeeAll={onSeeAll}
      header={
        <Pills
          testID="client-request-pills"
          options={REQUEST_PILLS}
          selected={pill}
          onSelect={onPill}
        />
      }
    />
  );
}
