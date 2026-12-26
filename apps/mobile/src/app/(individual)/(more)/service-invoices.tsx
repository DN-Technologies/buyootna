import { useLocalSearchParams } from 'expo-router';

import { ServiceInvoicesScreen } from '@/features/service-invoices';

// فواتير الخدمات: invoices companies addressed to this account. An invoice
// notification passes `invoiceId` to open that one's details
export default function ServiceInvoicesRoute() {
  const { invoiceId } = useLocalSearchParams<{ invoiceId?: string }>();
  return <ServiceInvoicesScreen mode="client" invoiceId={invoiceId} />;
}
