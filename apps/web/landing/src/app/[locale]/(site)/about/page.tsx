import type { Metadata } from 'next'
import Image from 'next/image'

import PageHeader from '@/components/layout/PageHeader'
import { getT } from '@/i18n/server'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return {
    title: t('meta.about.title'),
    description: t('meta.about.description'),
  }
}

const BODY = 'text-base leading-normal font-medium tracking-[-0.408px] text-ink'

export default async function AboutPage() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('pages.about.title')} />
      <div className="mx-auto flex w-full max-w-7xl flex-col gap-10 px-5 pt-4 pb-24 md:px-9">
        <section className="flex flex-col gap-6">
          <Image
            src="/landing/logo-full.png"
            alt="Buyootna"
            width={121}
            height={82}
          />
          <div className={BODY}>
            <p>{t('pages.about.intro')}</p>
            <p>{t('pages.about.vision')}</p>
            <p>{t('pages.about.mission')}</p>
          </div>
        </section>

        <p className="text-lg leading-[1.3] font-medium text-[#A0A0A0]">
          {t('pages.about.madeBy')}
        </p>

        <section className="flex flex-col gap-6">
          {/* The logo file is square with empty bands above and below */}
          <div className="relative h-20.5 w-32 overflow-hidden">
            <Image
              src="/landing/dar-alnokhba.png"
              alt={t('pages.about.darAlNokhba')}
              width={128}
              height={128}
              className="absolute top-1/2 left-0 -translate-y-1/2"
            />
          </div>
          <div className={BODY}>
            <p>{t('pages.about.dar1')}</p>
            <p>{t('pages.about.dar2')}</p>
            <p>{t('pages.about.dar3')}</p>
          </div>
        </section>
      </div>
    </>
  )
}
