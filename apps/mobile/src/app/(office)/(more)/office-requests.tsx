import { useRouter } from 'expo-router';

import CompanyRequestsScreen from '@/app/(company)/company-requests';

// «طلبات الخدمات» from the office's «المزيد»: the requests sent to it (the
// company list, as an office receives requests too), with a back arrow
export default function OfficeRequestsScreen() {
  const router = useRouter();
  return <CompanyRequestsScreen onBack={() => router.back()} />;
}
