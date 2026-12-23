import type { Metadata } from 'next'

import AlertForm from '@/components/account/AlertForm'
import RequireAccount from '@/components/account/RequireAccount'
import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t('meta.newAlert') }
}

export default async function NewAlertPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.newAlert.title')} />
      <RequireAccount text={t('pages.newAlert.guestText')}>
        <AlertForm />
      </RequireAccount>
    </>
  )
}
