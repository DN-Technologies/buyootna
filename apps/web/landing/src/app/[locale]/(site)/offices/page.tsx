import type { Metadata } from 'next'

import OfficeCard from '@/components/cards/OfficeCard'
import ListingShell, { EmptyResults } from '@/components/layout/ListingShell'
import ListSearchBar from '@/components/ui/ListSearchBar'
import Pagination from '@/components/ui/Pagination'
import { Link } from '@/i18n/navigation'
import { getI18n, getT } from '@/i18n/server'
import { getOffices } from '@/lib/data'
import { formatNumber } from '@/lib/format'
import {
  hrefWith,
  listParam,
  pageParam,
  param,
  type RawSearchParams,
} from '@/lib/searchParams'

export async function generateMetadata(): Promise<Metadata> {
  const t = await getT()
  return { title: t('meta.offices'), description: t('meta.officesText') }
}

const PAGE_SIZE = 16

export default async function OfficesPage({
  searchParams,
}: {
  searchParams: Promise<RawSearchParams>
}) {
  const params = await searchParams
  const { locale, t, term } = await getI18n()
  const search = param(params, 'search')
  const location = listParam(params, 'location').join(',') || undefined
  const page = pageParam(params)

  const { data, meta } = await getOffices({
    search,
    location,
    page,
    limit: PAGE_SIZE,
  })

  return (
    <ListingShell
      title={t('listing.offices')}
      countLabel={
        meta.total
          ? t('listing.officesCount', { count: formatNumber(meta.total) })
          : undefined
      }
    >
      <ListSearchBar
        action="/offices"
        placeholder={t('listing.searchOffice')}
        defaultValue={search}
        hidden={{ location }}
      />

      {location && (
        <p className="flex flex-wrap items-center gap-3 text-sm font-medium text-muted">
          <span>
            {t('listing.resultsIn', {
              value:
                locale === 'ar'
                  ? location.replaceAll(',', '، ') // i18n-ok: Arabic comma, Arabic page
                  : location.split(',').map(term).join(', '),
            })}
          </span>
          <Link href="/offices" className="font-bold text-brand">
            {t('listing.clearFilter')}
          </Link>
        </p>
      )}

      {data.length > 0 ? (
        <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {data.map((office) => (
            <OfficeCard key={office.id} office={office} />
          ))}
        </div>
      ) : (
        <EmptyResults message={t('listing.noOffices')} />
      )}

      <Pagination
        current={meta.current || page}
        totalPages={meta.totalPages}
        hrefFor={(target) =>
          hrefWith('/offices', { search, location, page: target })
        }
      />
    </ListingShell>
  )
}
