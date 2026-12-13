import { UserRow } from '../UserTable'

export interface ChangePlanDrawerProps {
  open: boolean
  onClose: () => void
  onSuccess?: (userId: string, planName: string) => void
  user?: UserRow | null
  userId?: string
  // The persona the plan is for; omitted: the account's default one
  identityId?: string
  userName?: string
  userEmail?: string
  accountType?: string
  currentPlanLabel?: string
  // «شراء باقة» from the list (5634:71036…); «تغيير الباقة» on the
  // details page (6105:74004…)
  title?: string
}

export type PlanTiming = 'immediate' | 'after_expiry'
