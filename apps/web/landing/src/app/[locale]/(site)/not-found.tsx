import PageHeader from '@/components/layout/PageHeader'
import { Link } from '@/i18n/navigation'
import { getT } from '@/i18n/server'

/** A page or an ad that isn't there (any more). */
export default async function NotFound() {
  const t = await getT()
  return (
    <>
      <PageHeader title={t('layout.notFound.title')} />
      <div className="mx-auto flex min-h-80 w-full max-w-7xl flex-col items-center justify-center gap-6 px-5 pb-24 text-center">
        <p className="max-w-105 text-base leading-normal font-medium text-muted">
          {t('layout.notFound.text')}
        </p>
        <Link
          href="/properties"
          className="flex h-12 items-center rounded-3xl bg-brand px-8 text-sm font-bold text-white transition hover:bg-brand-dark"
        >
          {t('layout.notFound.browse')}
        </Link>
      </div>
    </>
  )
}
