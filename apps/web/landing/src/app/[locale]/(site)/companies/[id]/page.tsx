/* eslint-disable @next/next/no-img-element -- project photos are uploaded to
   storage hosts the image optimizer isn't configured for */
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import ProviderProfile, {
  profileMetadata,
  ProfileSection,
} from '@/components/profile/ProviderProfile'
import { getCompany } from '@/lib/data'
import type { CompanyProfile } from '@/lib/types'

interface PageProps {
  params: Promise<{ id: string }>
}

const roleOf = (company: CompanyProfile) => company.specialty || 'شركة خدمات'

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const company = await getCompany((await params).id)
  if (!company) return { title: 'الشركة غير موجودة — بيوتنا' }
  return profileMetadata(company, `/companies/${company.id}`, roleOf(company))
}

/** A company's shared profile: its services and معرض الأعمال. */
export default async function CompanyPage({ params }: PageProps) {
  const company = await getCompany((await params).id)
  if (!company) notFound()

  return (
    <ProviderProfile
      profile={company}
      role={roleOf(company)}
      list={{ label: 'الشركات', href: '/companies' }}
      appPath={`company/${company.id}`}
    >
      {company.projects.length > 0 && (
        <ProfileSection title="معرض الأعمال">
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
