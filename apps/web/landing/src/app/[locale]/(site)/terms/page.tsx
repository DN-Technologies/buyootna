import type { Metadata } from 'next'

import LegalDocument from '@/components/layout/LegalDocument'
import PageHeader from '@/components/layout/PageHeader'
import { TERMS_OF_USE } from '@/lib/legal/terms'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.terms.title'),
    description: t('meta.terms.description'),
  }
}

export default async function TermsPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.legal.terms')} />
      <LegalDocument blocks={TERMS_OF_USE} />
    </>
  )
}
