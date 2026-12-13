import { useAdminGrantPopup } from '@/shared/hooks/notifications/useAdminGrantPopup';

/** Mounted once inside the query provider: see useAdminGrantPopup. */
export default function AdminGrantPopup() {
  useAdminGrantPopup();
  return null;
}
