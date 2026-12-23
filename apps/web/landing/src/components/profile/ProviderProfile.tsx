/* eslint-disable @next/next/no-img-element -- logos, covers and photos are
   uploaded to storage hosts the image optimizer isn't configured for */
import type { Metadata } from 'next'
import Image from 'next/image'
import type { ReactNode } from 'react'

import PageHeader from '@/components/layout/PageHeader'
import { StartChatButton } from '@/components/property/AdvertiserCard'
import InitialTile from '@/components/ui/InitialTile'
import ShareButton from '@/components/ui/ShareButton'
import { getI18n } from '@/i18n/server'
import type { Translate } from '@/i18n/translate'
import { appLink, SITE_URL, STORE_LINKS } from '@/lib/siteLinks'
import type { CompanyProfile, OfficeProfile } from '@/lib/types'
import { summarizeWeek } from '@/lib/workingHours'

/** What a shared profile link shows in WhatsApp and search results. */
export function profileMetadata(
  profile: CompanyProfile | OfficeProfile,
  path: string,
  role: string,
  t: Translate,
): Metadata {
  const title = t('meta.titled', { title: profile.name })
  const description =
    profile.bio?.trim().slice(0, 160) ||
    t('meta.profileText', { name: profile.name, role })
  // Without its own picture, the link still previews with Buyootna's logo
  const image =
    profile.logoUrl ?? profile.coverUrl ?? `${SITE_URL}/landing/logo-full.png`
  const url = `${SITE_URL}${path}`
  return {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      type: 'profile',
      images: [image],
    },
  }
}

/** A titled white card of the profile. */
export function ProfileSection({
  title,
  children,
}: {
  title: string
  children: ReactNode
}) {
  return (
    <section className="flex flex-col gap-2">
      <h2 className="flex h-10 items-center text-lg font-bold text-ink">
        {title}
      </h2>
      {children}
    </section>
  )
}

interface ProviderProfileProps {
  profile: CompanyProfile | OfficeProfile
  // Under the name: a company's specialty, or "Real estate office"
  role: string
  // The list this profile belongs to
  list: { label: string; href: string }
  // Its screen in the app: "company/<id>"
  appPath: string
  // Its own content: an office's ads, a company's projects
  children?: ReactNode
}

/**
 * A company's or office's public page, the one its shared link opens for
 * someone without the app: who they are, what they do, how to reach them,
 * and a way into the app.
 */
export default async function ProviderProfile({
  profile,
  role,
  list,
  appPath,
  children,
}: ProviderProfileProps) {
  const { locale, t, term } = await getI18n()
  const hours = summarizeWeek(profile.workingHours, locale)
  const licenseNumber = 'licenseNumber' in profile && profile.licenseNumber
  const place = [profile.latitude, profile.longitude]
  const hasPlace = place.every((value) => value !== null)

  return (
    <>
      <PageHeader crumb={profile.name} trail={[list]} />

      <main className="mx-auto flex w-full max-w-7xl flex-col gap-6 px-5 pb-24">
        <header className="overflow-hidden rounded-lg border border-line bg-white">
          {/* The app's 3:1 cover; the navy band without one */}
          <div className="relative h-28 w-full bg-brand md:h-48">
            {profile.coverUrl && (
              <img
                src={profile.coverUrl}
                alt=""
                className="absolute inset-0 h-full w-full object-cover"
              />
            )}
          </div>
          <div className="flex items-start gap-4 p-5">
            <div className="relative -mt-12 shrink-0 rounded-xl border-4 border-white bg-white">
              {profile.logoUrl ? (
                <img
                  src={profile.logoUrl}
                  alt={t('common.logoOf', { name: profile.name })}
                  className="h-20 w-20 rounded-lg object-cover md:h-24 md:w-24"
                />
              ) : (
                <InitialTile
                  name={profile.name}
                  size={80}
                  className="rounded-lg"
                />
              )}
            </div>
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <h1 className="flex items-center gap-2 text-xl leading-normal font-semibold text-ink md:text-2xl">
                <span className="min-w-0 break-words">{profile.name}</span>
                {profile.isVerified && (
                  <Image
                    src="/landing/detail-verified.svg"
                    alt={t('property.verified')}
                    width={18}
                    height={18}
                    className="shrink-0"
                  />
                )}
              </h1>
              <p className="text-base font-medium text-muted">{role}</p>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-sm font-medium text-muted">
                {profile.reviewsCount > 0 && (
                  <span className="flex items-center gap-1">
                    <Image
                      src="/landing/detail-star.svg"
                      alt=""
                      width={14}
                      height={14}
                    />
                    <span className="text-ink">
                      {profile.rating.toFixed(1)}
                    </span>
                    {t('profile.reviews', { count: profile.reviewsCount })}
                  </span>
                )}
                {profile.location && (
                  <span className="flex min-w-0 items-center gap-1">
                    <Image
                      src="/landing/card-location.svg"
                      alt=""
                      width={16}
                      height={16}
                    />
                    {hasPlace ? (
                      <a
                        href={`https://www.google.com/maps?q=${place.join(',')}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline-offset-4 hover:underline"
                      >
                        {term(profile.location)}
                      </a>
                    ) : (
                      term(profile.location)
                    )}
                  </span>
                )}
              </div>
            </div>
            <ShareButton
              path={`${list.href}/${profile.id}`}
              title={profile.name}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-[10px] border border-line bg-white transition hover:bg-surface"
            >
              <Image
                src="/landing/detail-share.svg"
                alt=""
                width={20}
                height={20}
              />
            </ShareButton>
          </div>
        </header>

        <div className="flex flex-col gap-6 lg:flex-row lg:items-start">
          <div className="order-2 flex min-w-0 flex-1 flex-col gap-6 lg:order-1">
            {profile.bio && (
              <ProfileSection title={t('profile.about')}>
                <p className="rounded-lg border border-line bg-white p-5 text-base leading-relaxed font-medium whitespace-pre-line text-ink">
                  {profile.bio}
                </p>
              </ProfileSection>
            )}
            {profile.services.length > 0 && (
              <ProfileSection title={t('profile.services')}>
                <ul className="grid gap-3 sm:grid-cols-2">
                  {profile.services.map((service) => (
                    <li
                      key={service.id}
                      className="flex flex-col gap-1 rounded-lg border border-line bg-white p-4"
                    >
                      <h3 className="text-[15px] font-semibold text-ink">
                        {service.title}
                      </h3>
                      <p className="text-sm font-medium text-muted">
                        {service.description}
                      </p>
                    </li>
                  ))}
                </ul>
              </ProfileSection>
            )}
            {children}
          </div>

          <aside className="order-1 flex w-full shrink-0 flex-col gap-4 rounded-lg bg-tag px-5 pt-4 pb-6 lg:sticky lg:top-6 lg:order-2 lg:w-90">
            <h2 className="flex h-10 items-center text-base font-bold text-ink">
              {t('profile.contact', { name: profile.name })}
            </h2>
            <div className="flex flex-col gap-2">
              <a
                data-testid="profile-open-app"
                href={appLink(appPath)}
                className="flex h-12 w-full items-center justify-center rounded-3xl border border-brand bg-white text-sm font-bold text-brand transition hover:bg-surface"
              >
                {t('property.openInApp')}
              </a>
              <p className="py-1 text-center text-sm font-medium text-muted">
                {t('profile.noApp')}{' '}
                <a
                  href={STORE_LINKS.appStore}
                  className="font-bold text-brand underline underline-offset-4"
                >
                  {t('profile.getApp')}
                </a>
              </p>
              <StartChatButton />
              {profile.phone && (
                <a
                  href={`tel:${profile.phone}`}
                  className="flex h-12 w-full items-center justify-center gap-2 rounded-3xl text-sm font-bold text-brand transition hover:bg-white"
                >
                  <Image
                    src="/landing/detail-phone.svg"
                    alt=""
                    width={16}
                    height={16}
                  />
                  {t('property.call')}
                </a>
              )}
            </div>
            {hours.length > 0 && (
              <div className="flex flex-col gap-2 border-t border-line pt-4">
                <h3 className="text-sm font-bold text-ink">
                  {t('profile.hours')}
                </h3>
                <dl className="flex flex-col gap-1.5 text-sm font-medium">
                  {hours.map((line) => (
                    <div key={line.days} className="flex justify-between gap-4">
                      <dt className="shrink-0 text-muted">{line.days}</dt>
                      <dd className="text-ink">{line.hours}</dd>
                    </div>
                  ))}
                </dl>
              </div>
            )}
            {licenseNumber && (
              <p className="flex items-center justify-center gap-1.5 text-[15px] font-medium text-ink">
                <Image
                  src="/landing/detail-license.svg"
                  alt=""
                  width={14.5}
                  height={16}
                />
                {t('property.license')} <span dir="ltr">{licenseNumber}</span>
              </p>
            )}
          </aside>
        </div>
      </main>
    </>
  )
}
