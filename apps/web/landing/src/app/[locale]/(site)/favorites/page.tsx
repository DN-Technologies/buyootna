import type { Metadata } from 'next'
import Image from 'next/image'

import GuestPrompt from '@/components/layout/GuestPrompt'
import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.favorites.title'),
    description: t('meta.favorites.description'),
  }
}

/** Saved ads belong to an account; a visitor is invited to sign in. */
export default async function FavoritesPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.favorites.title')} />
      <GuestPrompt
        icon={
          <div className="flex flex-col items-center gap-2">
            <Image
              src="/landing/guest-heart.svg"
              alt=""
              width={64}
              height={64}
            />
            <Image
              src="/landing/guest-shadow.svg"
              alt=""
              width={64}
              height={5}
            />
          </div>
        }
        title={t('pages.favorites.guestTitle')}
        text={t('pages.favorites.guestText')}
      />
    </>
  )
}
