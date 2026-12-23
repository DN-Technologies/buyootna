import type { Metadata } from 'next'
import Image from 'next/image'

import GuestPrompt from '@/components/layout/GuestPrompt'
import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.activity.title'),
    description: t('meta.activity.description'),
  }
}

/** Ads, alerts and quote requests belong to an account; a visitor is invited to sign in. */
export default async function ActivityPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.activity.title')} />
      <GuestPrompt
        icon={
          <Image
            src="/landing/guest-activity.svg"
            alt=""
            width={112}
            height={77}
          />
        }
        title={t('pages.activity.guestTitle')}
        text={t('pages.activity.guestText')}
      />
    </>
  )
}
