/* eslint-disable @next/next/no-img-element -- company logos are uploaded to
   storage hosts the image optimizer isn't configured for */
'use client'

import Image from 'next/image'

import InitialTile from '@/components/ui/InitialTile'
import { useT, useTerm } from '@/i18n/client'
import { Link } from '@/i18n/navigation'
import { splitServices } from '@/lib/format'
import type { Company } from '@/lib/types'
import AccountAction from '@/components/ui/AccountAction'

/** A service company: logo, services, rating, projects and the quote CTA. */
export default function CompanyCard({ company }: { company: Company }) {
  const t = useT()
  const term = useTerm()
  const services = splitServices(company.category).slice(0, 3)

  return (
    <article className="flex h-full w-full flex-col gap-4 rounded-md border border-line bg-[#FEFEFE] p-3.5">
      <div className="flex items-start gap-2.5">
        {company.logoUrl ? (
          <img
            src={company.logoUrl}
            alt={t('common.logoOf', { name: company.name })}
            loading="lazy"
            className="h-19 w-19 shrink-0 rounded-sm object-cover"
          />
        ) : (
          <InitialTile name={company.name} size={76} className="rounded-sm" />
        )}

        <div className="flex min-w-0 flex-1 flex-col gap-3">
          <div className="flex items-center gap-1.5">
            <h3 className="truncate text-base font-semibold leading-tight text-ink">
              <Link
                href={`/companies/${company.id}`}
                className="transition hover:text-brand"
              >
                {company.name}
              </Link>
            </h3>
            {company.isVerified && (
              <Image
                src="/landing/verified.svg"
                alt={t('common.verified')}
                width={11}
                height={12}
              />
            )}
          </div>

          {services.length > 0 && (
            <ul className="flex flex-wrap gap-2">
              {services.map((service) => (
                <li
                  key={service}
                  className="rounded-xl bg-tag px-1.75 py-1 text-sm font-medium text-brand"
                >
                  {term(service)}
                </li>
              ))}
            </ul>
          )}

          <div className="flex items-center gap-3">
            <span className="flex items-center gap-0.5 text-sm font-medium text-ink">
              <Image src="/landing/star.svg" alt="" width={12} height={12} />
              {company.rating.toFixed(1)}
            </span>
            <span className="text-[13px] font-medium text-muted">
              {t('cards.reviews', { count: company.reviewsCount })}
            </span>
          </div>
        </div>

        <AccountAction
          aria-label={t('common.addToFavorites')}
          className="shrink-0 pt-2.5"
        >
          <Image
            src="/landing/company-heart.svg"
            alt=""
            width={24}
            height={24}
          />
        </AccountAction>
      </div>

      <dl className="mt-auto flex items-stretch justify-between border-t border-line px-2 pt-4 text-center font-medium">
        <div className="flex flex-1 flex-col gap-2">
          <dt className="text-sm text-ink">{t('cards.serviceArea')}</dt>
          <dd className="truncate text-[13px] text-muted">
            {company.serviceArea
              ? term(company.serviceArea)
              : t('common.kuwait')}
          </dd>
        </div>
        <div className="mx-2 w-px bg-line" />
        <div className="flex flex-1 flex-col gap-2">
          <dt className="text-sm text-ink">{company.projectsCount}</dt>
          <dd className="text-[13px] text-muted">{t('cards.projectsDone')}</dd>
        </div>
      </dl>

      <div className="flex items-center gap-2">
        {/* Both need an account */}
        <AccountAction className="flex h-11 flex-1 items-center justify-center rounded-full bg-brand text-sm font-semibold text-white transition hover:bg-brand-dark">
          {t('common.requestQuote')}
        </AccountAction>
        <AccountAction
          aria-label={t('common.chat')}
          className="flex h-11 flex-1 items-center justify-center rounded-full border border-[#E2E8F0] bg-white transition hover:bg-tag"
        >
          <Image
            src="/landing/company-chat.svg"
            alt=""
            width={20}
            height={20}
          />
        </AccountAction>
      </div>
    </article>
  )
}
