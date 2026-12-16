'use client'

import ChangePackageDrawer from '@/components/users/packages/ChangePackageDrawer'
import AddExceptionalFeatureDrawer from '@/components/users/packages/AddExceptionalFeatureDrawer'
import AddCouponModal from '@/components/users/AddCouponModal'
import SuccessToast from '@/components/users/SuccessToast'
import SendNotificationModal from '@/components/users/SendNotificationModal'
import SuspendUserModal from '@/components/users/SuspendUserModal'
import BlockUserModal from '@/components/users/BlockUserModal'
import ReactivateUserModal from '@/components/users/ReactivateUserModal'
import type { UserRow } from '@/components/users/UserTable'
import { updateUserStatus } from '@/lib/admin-users'
import type { AdminUserDetail } from '@/lib/admin-users'
import type { useUserDetailDialogs } from './useUserDetailDialogs'
import type { UserDetailView } from './user-detail.utils'

interface UserDetailDialogsProps {
  user: AdminUserDetail
  identityId: string | undefined
  view: UserDetailView
  dialogs: ReturnType<typeof useUserDetailDialogs>
  // Reloads the page's user (a new plan shows in the header and tabs)
  onRefresh?: () => void
}

/** The header's drawers and modal (for the selected persona) and the toast. */
export default function UserDetailDialogs({
  user,
  identityId,
  view,
  dialogs,
  onRefresh,
}: UserDetailDialogsProps) {
  const { openDialog, closeDialog, showToast } = dialogs
  const name = view.displayName

  // The list's dialogs take a table row: the same account, as one
  const row: UserRow = {
    id: user.id,
    name,
    email: user.email || '',
    phone: user.phone || undefined,
    accountType: view.accountType as UserRow['accountType'],
    subscriptionPlan: user.activePlan?.name || 'العادية',
    accountStatus: view.statusLabel,
    registrationDate: '',
  }

  // Suspend / ban / reactivate (D38): the page shows the new state
  const setStatus = async (
    status: 'active' | 'blocked' | 'suspended',
    done: string,
    failed: string,
  ) => {
    try {
      await updateUserStatus(user.id, status)
      closeDialog()
      showToast(done)
      onRefresh?.()
    } catch (err) {
      console.error('Failed to change the account status:', err)
      showToast(failed)
    }
  }

  return (
    <>
      {/* Floating Success Toast (Figma Node 5634:72196) */}
      <SuccessToast
        message={dialogs.toastMessage || ''}
        isOpen={!!dialogs.toastMessage}
        onClose={dialogs.dismissToast}
      />

      <ChangePackageDrawer
        open={openDialog === 'change_package'}
        onClose={closeDialog}
        onSuccess={() => {
          showToast('تم تغيير الباقة بنجاح.')
          onRefresh?.()
        }}
        userId={user.id}
        identityId={identityId}
        userName={name}
        userEmail={user.email || '—'}
        accountType={view.accountType}
        currentPlanLabel={user.activePlan?.name || 'العادية'}
      />

      <AddExceptionalFeatureDrawer
        userId={user.id}
        identityId={identityId}
        open={openDialog === 'add_exceptional_feature'}
        onClose={closeDialog}
        onSuccess={() => {
          showToast(`تم منح مميزات استثنائية للمستخدم “${name}” بنجاح.`)
          onRefresh?.()
        }}
      />

      {/* Add Discount Coupon Modal (Figma Nodes 5634:71560, 5634:71598, 5634:71780) */}
      <AddCouponModal
        user={{ id: user.id, name, email: user.email }}
        isOpen={openDialog === 'add_coupon'}
        onClose={closeDialog}
        onSuccess={() =>
          showToast(`تم اضافة كوبون خصم للمستخدم “${name}” بنجاح.`)
        }
      />

      {/* اجراءات (Figma 5634:112892): the list's dialogs */}
      <SendNotificationModal
        user={row}
        isOpen={openDialog === 'send_notification'}
        onClose={closeDialog}
        onSuccess={(_count, title) => {
          closeDialog()
          showToast(`تم إرسال إشعار "${title}" للمستخدم بنجاح`)
        }}
      />

      <SuspendUserModal
        user={row}
        isOpen={openDialog === 'disable_account'}
        onClose={closeDialog}
        onConfirm={() =>
          setStatus(
            'suspended',
            `تم إيقاف حساب “${name}” بنجاح`,
            'حدث خطأ أثناء إيقاف الحساب',
          )
        }
      />

      <BlockUserModal
        user={row}
        isOpen={openDialog === 'block_user'}
        onClose={closeDialog}
        onConfirm={() =>
          setStatus(
            'blocked',
            `تم حظر حساب “${name}” بنجاح`,
            'حدث خطأ أثناء حظر الحساب',
          )
        }
      />

      <ReactivateUserModal
        user={row}
        isOpen={openDialog === 'reactivate'}
        onClose={closeDialog}
        onConfirm={() =>
          setStatus(
            'active',
            view.statusLabel === 'محظور'
              ? `تم إلغاء حظر “${name}” بنجاح`
              : `تم إعادة تفعيل حساب “${name}” بنجاح`,
            'حدث خطأ أثناء إعادة تفعيل الحساب',
          )
        }
      />
    </>
  )
}
