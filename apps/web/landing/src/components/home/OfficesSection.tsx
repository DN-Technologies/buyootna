import OfficeCard from '@/components/cards/OfficeCard'
import Section from '@/components/ui/Section'
import SectionHeader from '@/components/ui/SectionHeader'
import { getT } from '@/i18n/server'
import type { Office } from '@/lib/types'

/** "Real estate offices": two rows of four offices. */
export default async function OfficesSection({
  offices,
}: {
  offices: Office[]
}) {
  if (offices.length === 0) return null
  const t = await getT()

  return (
    <Section className="flex flex-col gap-10">
      <SectionHeader title={t('home.offices')} allHref="/offices" />
      <div className="grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
        {offices.map((office) => (
          <OfficeCard key={office.id} office={office} />
        ))}
      </div>
    </Section>
  )
}
