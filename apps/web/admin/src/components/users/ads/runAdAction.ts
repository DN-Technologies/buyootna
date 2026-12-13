import type { AdminUserProperty } from '@/lib/admin-users'
import { updateProperty } from '@/lib/admin-properties'
import { deleteReportedProperty } from '@/lib/admin-reports'
import type { ConfirmActionPayload, ConfirmActionType } from './ConfirmActionDialog'

export const AD_ACTION_SUCCESS: Record<ConfirmActionType, string> = {
  delete: 'تم حذف الإعلان بنجاح.',
  hide: 'تم اخفاء الإعلان بنجاح.',
  republish: 'تم اعادة نشر الإعلان بنجاح.',
}

/**
 * What «حذف» / «اخفاء» / «اعادة النشر» do. «اعادة النشر» shows a hidden ad
 * again, or puts an archived one (ended or closed) back live (D29).
 */
export async function runAdAction(
  property: AdminUserProperty,
  type: ConfirmActionType,
  { reason, notifyEmail, notifyApp }: ConfirmActionPayload,
): Promise<void> {
  const notice = { reason: reason || undefined, notifyEmail, notifyApp }
  if (type === 'delete') {
    await deleteReportedProperty(property.id, notice)
  } else if (type === 'hide') {
    await updateProperty(property.id, { isHidden: true, ...notice })
  } else if (property.isHidden) {
    await updateProperty(property.id, { isHidden: false, ...notice })
  } else {
    await updateProperty(property.id, { status: 'ACTIVE', ...notice })
  }
}
