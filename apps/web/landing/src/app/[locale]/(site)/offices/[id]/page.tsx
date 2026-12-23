import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import PropertyCard from '@/components/cards/PropertyCard'
import ProviderProfile, {
  profileMetadata,
  ProfileSection,
} from '@/components/profile/ProviderProfile'
import { getT } from '@/i18n/server'
import { getOffice } from '@/lib/data'

interface PageProps {
  params: Promise<{ id: string }>
}

// The newest ones; the app has them all
const ADS_SHOWN = 12

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const office = await getOffice((await params).id)
  const t = await getT()
  if (!office) return { title: t('meta.officeMissing') }
  return profileMetadata(
    office,
    `/offices/${office.id}`,
    t('profile.office'),
    t,
  )
}

/** An office's shared profile: its services and its live ads. */
export default async function OfficePage({ params }: PageProps) {
  const office = await getOffice((await params).id)
  if (!office) notFound()
  const t = await getT()

  return (
    <ProviderProfile
      profile={office}
      role={t('profile.office')}
      list={{ label: t('profile.offices'), href: '/offices' }}
      appPath={`office/${office.id}`}
    >
      {office.properties.length > 0 && (
        <ProfileSection
          title={t('profile.officeAds', { count: office.listingsCount })}
        >
          <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
            {office.properties.slice(0, ADS_SHOWN).map((property) => (
              <PropertyCard key={property.id} property={property} />
            ))}
          </div>
        </ProfileSection>
      )}
    </ProviderProfile>
  )
}
