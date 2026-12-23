/* eslint-disable @next/next/no-img-element -- project photos are uploaded to
   storage hosts the image optimizer isn't configured for */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import ProviderProfile, {
  profileMetadata,
  ProfileSection,
} from '@/components/profile/ProviderProfile'
import { getI18n } from '@/i18n/server'
import type { Translate } from '@/i18n/translate'
import { getCompany } from '@/lib/data'
import type { CompanyProfile } from '@/lib/types'

interface PageProps {
  params: Promise<{ id: string }>
}

const roleOf = (
  company: CompanyProfile,
  t: Translate,
  term: (arabic: string) => string,
) => (company.specialty ? term(company.specialty) : t('profile.serviceCompany'))

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const company = await getCompany((await params).id)
  const { t, term } = await getI18n()
  if (!company) return { title: t('meta.companyMissing') }
  return profileMetadata(
    company,
    `/companies/${company.id}`,
    roleOf(company, t, term),
    t,
  )
}

/** A company's shared profile: its services and portfolio. */
export default async function CompanyPage({ params }: PageProps) {
  const company = await getCompany((await params).id)
  if (!company) notFound()
  const { t, term } = await getI18n()

  return (
    <ProviderProfile
      profile={company}
      role={roleOf(company, t, term)}
      list={{ label: t('profile.companies'), href: '/companies' }}
      appPath={`company/${company.id}`}
    >
      {company.projects.length > 0 && (
        <ProfileSection title={t('profile.portfolio')}>
          <ul className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {company.projects.map((project) => (
              <li
                key={project.id}
                className="overflow-hidden rounded-lg border border-line bg-white"
              >
                <div className="aspect-4/3 w-full bg-tag">
                  {project.imageUrl && (
                    <img
                      src={project.imageUrl}
                      alt={project.title}
                      loading="lazy"
                      className="h-full w-full object-cover"
                    />
                  )}
                </div>
                <div className="flex flex-col gap-1 p-4">
                  <h3 className="text-[15px] font-semibold text-ink">
                    {project.title}
                  </h3>
                  {project.description && (
                    <p className="line-clamp-2 text-sm font-medium text-muted">
                      {project.description}
                    </p>
                  )}
                </div>
              </li>
            ))}
          </ul>
        </ProfileSection>
      )}
    </ProviderProfile>
  )
}
