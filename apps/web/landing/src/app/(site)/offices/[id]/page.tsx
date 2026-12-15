import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import PropertyCard from '@/components/cards/PropertyCard'
import ProviderProfile, {
  profileMetadata,
  ProfileSection,
} from '@/components/profile/ProviderProfile'
import { getOffice } from '@/lib/data'

interface PageProps {
  params: Promise<{ id: string }>
}

const ROLE = 'مكتب عقاري'
// The newest ones; the app has them all
const ADS_SHOWN = 12

export async function generateMetadata({
  params,
}: PageProps): Promise<Metadata> {
  const office = await getOffice((await params).id)
  if (!office) return { title: 'المكتب غير موجود — بيوتنا' }
  return profileMetadata(office, `/offices/${office.id}`, ROLE)
}

/** An office's shared profile: its services and its live ads. */
export default async function OfficePage({ params }: PageProps) {
  const office = await getOffice((await params).id)
  if (!office) notFound()

  return (
    <ProviderProfile
      profile={office}
      role={ROLE}
      list={{ label: 'المكاتب العقارية', href: '/offices' }}
      appPath={`office/${office.id}`}
    >
      {office.properties.length > 0 && (
        <ProfileSection title={`إعلانات المكتب (${office.listingsCount})`}>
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
