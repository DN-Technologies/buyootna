import type { Metadata } from 'next'

import LegalDocument from '@/components/layout/LegalDocument'
import PageHeader from '@/components/layout/PageHeader'
import { REFUND_POLICY } from '@/lib/legal/refund'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.refund.title'),
    description: t('meta.refund.description'),
  }
}

export default async function RefundPolicyPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.legal.refund')} />
      <LegalDocument blocks={REFUND_POLICY} />
    </>
  )
}
