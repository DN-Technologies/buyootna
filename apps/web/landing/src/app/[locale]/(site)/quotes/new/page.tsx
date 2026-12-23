import type { Metadata } from 'next'

import QuoteForm from '@/components/account/QuoteForm'
import RequireAccount from '@/components/account/RequireAccount'
import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t('meta.newQuote') }
}

export default async function NewQuotePage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.newQuote.title')} />
      <RequireAccount text={t('pages.newQuote.guestText')}>
        <QuoteForm />
      </RequireAccount>
    </>
  )
}
