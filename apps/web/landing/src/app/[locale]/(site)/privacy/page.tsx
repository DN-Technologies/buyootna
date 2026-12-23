import type { Metadata } from 'next'

import LegalDocument from '@/components/layout/LegalDocument'
import PageHeader from '@/components/layout/PageHeader'
import { PRIVACY_POLICY } from '@/lib/legal/privacy'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.privacy.title'),
    description: t('meta.privacy.description'),
  }
}

export default async function PrivacyPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.legal.privacy')} />
      <LegalDocument blocks={PRIVACY_POLICY} />
    </>
  )
}
