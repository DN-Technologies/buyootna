import type { Metadata } from 'next'
import Image from 'next/image'

import GuestPrompt from '@/components/layout/GuestPrompt'
import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.chats.title'),
    description: t('meta.chats.description'),
  }
}

/** Chats belong to an account; a visitor is invited to sign in. */
export default async function ChatsPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.chats.title')} />
      <GuestPrompt
        icon={
          <Image src="/landing/guest-chat.svg" alt="" width={112} height={77} />
        }
        title={t('pages.chats.guestTitle')}
        text={t('pages.chats.guestText')}
      />
    </>
  )
}
