'use client'

import { useState } from 'react'

import AdForm from '@/components/account/AdForm'
import RequireAccount from '@/components/account/RequireAccount'
import PageHeader from '@/components/layout/PageHeader'
import { useT } from '@/i18n/client'

export default function NewAdPage() {
  const t = useT()
  const [step, setStep] = useState<'form' | 'preview'>('form')

  return (
    <>
      <PageHeader
        title={
          step === 'preview' ? t('pages.newAd.preview') : t('pages.newAd.title')
        }
        trail={
          step === 'preview'
            ? [{ label: t('pages.newAd.title'), href: '/ads/new' }]
            : []
        }
      />
      <RequireAccount text={t('pages.newAd.guestText')}>
        <AdForm onStep={setStep} />
      </RequireAccount>
    </>
  )
}
