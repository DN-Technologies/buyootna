'use client'

import Image from 'next/image'
import { useRouter } from '@/i18n/navigation'
import { useCallback, useEffect, useMemo, useState } from 'react'

import { FormError, TextField } from '@/components/auth/fields'
import SuccessDialog from '@/components/auth/SuccessDialog'
import {
  FormCard,
  FormFooter,
  ImagesField,
  MultiSelectField,
  OUTLINE_BUTTON,
  RadioRow,
  Row,
  SelectField,
  SOLID_BUTTON,
  Stepper,
  TextBlock,
  Toast,
  Toggle,
} from '@/components/forms/controls'
import MapPickerField, { type Coords } from '@/components/forms/MapPickerField'
import Modal from '@/components/ui/Modal'
import {
  createAd,
  getFeatures,
  getPublishOptions,
  isOutOfAds,
  uploadImages,
  type AdPayload,
  type FeatureOption,
  type PublishOption,
} from '@/lib/account'
import { errorMessage, isPhone } from '@/lib/auth'
import {
  CATEGORY_LABELS,
  categoryFields,
  LAND_USES,
  landUseLabel,
  NEW_AD_CATEGORIES,
  RENTAL_STATUSES,
} from '@/lib/categories'
import { PRICE_QUALIFIER_MESSAGE, qualifiesPrice } from '@/lib/clearPrice'
import { formatNumber } from '@/lib/format'
import { AREAS, GOVERNORATES } from '@/lib/locations'
import { useSession } from '@/lib/session'
import type { ListingType } from '@/lib/types'
import { useStartAlign, useT, useTerm } from '@/i18n/client'

const TYPES: { id: ListingType; label: string }[] = [
  // Shown through term()
  { id: 'SALE', label: 'بيع' }, // i18n-ok: data label
  { id: 'RENT', label: 'إيجار' }, // i18n-ok: data label
  { id: 'EXCHANGE', label: 'بدل' }, // i18n-ok: data label
]

// What a new ad can be listed as; an exchange is only ever land or a house
const categoriesOf = (type: ListingType) =>
  (type === 'EXCHANGE' ? ['LAND', 'HOUSE'] : NEW_AD_CATEGORIES).map((id) => ({
    id,
    label: CATEGORY_LABELS[id],
  }))

interface Form {
  type: ListingType
  governorateId: string
  areaId: string
  coords: Coords | null
  category: string
  areaSize: string
  propertyAge: string
  automatedNumber: string
  requestYear: string
  requiredYear: string
  beds: number
  baths: number
  floors: number
  // What the category adds (requirements doc)
  floorNumber: number
  apartmentsCount: number
  rentalStatus: string
  landUse: string
  unitsCount: number
  monthlyIncome: string
  isCultivated: boolean
  isBuilt: boolean
  isOwner: boolean
  features: string[]
  showPrice: boolean
  price: string
  showIncome: boolean
  income: string
  phone: string
  additionalExpenses: string
  rentConditions: string
  allocationStatus: string
  description: string
  slotId: string
  photos: File[]
}

const EMPTY: Form = {
  type: 'SALE',
  governorateId: '',
  areaId: '',
  coords: null,
  category: '',
  areaSize: '',
  propertyAge: '',
  automatedNumber: '',
  requestYear: '',
  requiredYear: '',
  beds: 1,
  baths: 1,
  floors: 1,
  floorNumber: 0,
  apartmentsCount: 0,
  rentalStatus: '',
  landUse: '',
  unitsCount: 0,
  monthlyIncome: '',
  isCultivated: false,
  isBuilt: false,
  isOwner: false,
  features: [],
  showPrice: true,
  price: '',
  showIncome: false,
  income: '',
  phone: '',
  additionalExpenses: '',
  rentConditions: '',
  allocationStatus: '',
  description: '',
  slotId: '',
  photos: [],
}

type Errors = Partial<Record<keyof Form, string>>

const digits = (text: string) => text.replace(/[^\d]/g, '')
const isYear = (text: string) => /^(19|20)\d{2}$/.test(text)

/** One line of the preview: a grey label over its value. */
function Fact({
  label,
  value,
}: {
  label: string
  value?: string | number | null
}) {
  if (value === undefined || value === null || value === '') return null
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm font-medium text-muted">{label}</span>
      <span className="text-[15px] font-bold whitespace-pre-line text-ink">
        {value}
      </span>
    </div>
  )
}

/**
 * Posting an ad: the form (its fields follow the listing type and the
 * category), then a preview, then publishing with the free ad or a package.
 * It can also be saved as a draft at either step.
 */
export default function AdForm({
  onStep,
}: {
  onStep: (step: 'form' | 'preview') => void
}) {
  const t = useT()
  const term = useTerm()
  const startAlign = useStartAlign()
  const router = useRouter()
  const session = useSession()
  const [form, setForm] = useState<Form>(EMPTY)
  const [errors, setErrors] = useState<Errors>({})
  const [step, setStep] = useState<'form' | 'preview'>('form')
  const [options, setOptions] = useState<PublishOption[] | null>(null)
  const [features, setFeatures] = useState<Record<
    ListingType,
    FeatureOption[]
  > | null>(null)
  const [busy, setBusy] = useState<'publish' | 'draft' | null>(null)
  const [error, setError] = useState('')
  const [toast, setToast] = useState('')
  const [publishedId, setPublishedId] = useState<string | null>(null)
  const [outOfAds, setOutOfAds] = useState(false)
  // One key per publish attempt: a retry returns the ad already made
  const [submissionKey, setSubmissionKey] = useState(() => crypto.randomUUID())

  const set = <K extends keyof Form>(key: K, value: Form[K]) => {
    setForm((current) => ({ ...current, [key]: value }))
    if (errors[key]) setErrors((current) => ({ ...current, [key]: undefined }))
  }
  const clearToast = useCallback(() => setToast(''), [])

  useEffect(() => {
    getPublishOptions()
      .then(({ options: found }) => {
        setOptions(found)
        setForm((current) => ({ ...current, slotId: found[0]?.slotId ?? '' }))
      })
      .catch(() => setOptions([]))
    getFeatures()
      .then(setFeatures)
      .catch(() => {})
  }, [])

  const exchange = form.type === 'EXCHANGE'
  const fields = categoryFields(form.category || 'HOUSE')
  // An individual advertises as the owner; a company or office must state
  // the price of a sale or rent ad (Ministry of Commerce, December 2024)
  const individual = session.type === 'INDIVIDUAL'
  const priceRequired = !!session.type && !individual && !exchange
  const showPrice = priceRequired || form.showPrice
  // A building's مدخول العقار on a rent / exchange ad (a sale has its toggle)
  const buildingIncome = fields.apartments && form.type !== 'SALE'
  const areaOptions = AREAS[form.governorateId] ?? []
  const featureOptions = features?.[form.type] ?? []
  const governorate = GOVERNORATES.find(
    (item) => item.id === form.governorateId,
  )
  const area = areaOptions.find((item) => item.id === form.areaId)
  const location = [governorate?.label, area?.label].filter(Boolean).join(' - ')
  const free = options?.find((option) => option.type === 'FREE_QUOTA')

  const changeType = (type: ListingType) => {
    setForm((current) => ({
      ...current,
      type,
      // Categories and features differ by type
      category: categoriesOf(type).some((c) => c.id === current.category)
        ? current.category
        : '',
      features: [],
    }))
    setErrors({})
  }

  const validate = (): Errors => {
    const found: Errors = {}
    if (!form.governorateId)
      found.governorateId = t('forms.ad.governorateRequired')
    if (!form.areaId) found.areaId = t('forms.ad.areaRequired')
    if (!form.coords) found.coords = t('forms.ad.setOnMap')
    if (!form.category) found.category = t('forms.ad.categoryRequired')
    if (!Number(form.areaSize)) found.areaSize = t('forms.ad.sizeRequired')
    if (exchange) {
      if (!isYear(form.requestYear)) found.requestYear = t('forms.ad.validYear')
      if (!isYear(form.requiredYear))
        found.requiredYear = t('forms.ad.validYear')
    }
    if (showPrice && !Number(form.price)) {
      found.price = priceRequired
        ? t('forms.ad.priceRequired')
        : t('forms.ad.priceOrHide')
    }
    if (!isPhone(form.phone)) found.phone = t('auth.business.invalidPhone')
    if (!form.description.trim())
      found.description = t('forms.ad.detailsRequired')
    else if (qualifiesPrice(form.description))
      found.description = t(PRICE_QUALIFIER_MESSAGE)
    return found
  }

  const payload = (isDraft: boolean, images: string[]): AdPayload => ({
    isDraft,
    submissionKey: isDraft ? undefined : submissionKey,
    planSlotId: isDraft ? undefined : form.slotId || undefined,
    type: form.type,
    category: form.category,
    governorateId: form.governorateId,
    areaId: form.areaId || undefined,
    location,
    latitude: form.coords?.lat,
    longitude: form.coords?.lng,
    areaSize: Number(form.areaSize),
    beds: fields.rooms ? form.beds : undefined,
    baths: fields.baths ? form.baths : undefined,
    floors: fields.floors ? form.floors : undefined,
    floorNumber: fields.floorNumber ? form.floorNumber : undefined,
    apartmentsCount: fields.apartments ? form.apartmentsCount : undefined,
    rentalStatus:
      fields.apartments && form.rentalStatus ? form.rentalStatus : undefined,
    landUse: fields.landUse && form.landUse ? form.landUse : undefined,
    unitsCount: fields.units ? form.unitsCount : undefined,
    monthlyIncome:
      fields.units && form.monthlyIncome
        ? Number(form.monthlyIncome)
        : undefined,
    isCultivated: fields.farm ? form.isCultivated : undefined,
    isBuilt: fields.farm ? form.isBuilt : undefined,
    isOwner: individual ? form.isOwner : undefined,
    propertyAge:
      !exchange && fields.propertyAge && form.propertyAge
        ? Number(form.propertyAge)
        : undefined,
    automatedNumber:
      !exchange && form.automatedNumber ? form.automatedNumber : undefined,
    features: featureOptions.filter((feature) =>
      form.features.includes(feature.id),
    ),
    price: showPrice && form.price ? Number(form.price) : undefined,
    propertyIncome:
      ((form.type === 'SALE' && form.showIncome) || buildingIncome) &&
      form.income
        ? Number(form.income)
        : undefined,
    requestYear: exchange ? Number(form.requestYear) : undefined,
    requiredYear: exchange ? Number(form.requiredYear) : undefined,
    allocationStatus:
      (exchange || fields.landUse) && form.allocationStatus
        ? form.allocationStatus.trim()
        : undefined,
    additionalExpenses:
      form.type === 'RENT' && form.additionalExpenses
        ? form.additionalExpenses.trim()
        : undefined,
    rentConditions:
      form.type === 'RENT' && form.rentConditions
        ? form.rentConditions.trim()
        : undefined,
    phoneNumber: form.phone.replace(/\s+/g, ''),
    description: form.description.trim(),
    images,
  })

  const goTo = (next: 'form' | 'preview') => {
    setStep(next)
    onStep(next)
    window.scrollTo({ top: 0 })
  }

  const preview = () => {
    const found = validate()
    setErrors(found)
    setError(Object.keys(found).length ? t('forms.fillRequired') : '')
    if (Object.keys(found).length === 0) goTo('preview')
  }

  const send = async (isDraft: boolean) => {
    // A draft is checked like a published ad, so it is ready to go live later
    const found = validate()
    if (Object.keys(found).length > 0) {
      setErrors(found)
      setError(t('forms.fillRequired'))
      if (step === 'preview') goTo('form')
      return
    }
    if (!isDraft && individual && !form.isOwner) {
      setError(t('forms.ad.confirmOwner'))
      return
    }
    if (!isDraft && options !== null && options.length === 0) {
      setOutOfAds(true)
      return
    }
    setBusy(isDraft ? 'draft' : 'publish')
    setError('')
    try {
      const images = await uploadImages(form.photos)
      const ad = await createAd(payload(isDraft, images))
      if (isDraft) {
        setToast(t('forms.ad.savedDraft'))
        setForm({ ...EMPTY, slotId: form.slotId })
        goTo('form')
      } else {
        setPublishedId(ad.id)
      }
    } catch (err) {
      if (isOutOfAds(err)) setOutOfAds(true)
      else setError(errorMessage(err, t('forms.ad.saveFailed')))
      // A failed publish may be retried with the same key; a refused one starts fresh
      if (isOutOfAds(err)) setSubmissionKey(crypto.randomUUID())
    } finally {
      setBusy(null)
    }
  }

  const photoUrls = useMemo(
    () => form.photos.map((file) => URL.createObjectURL(file)),
    [form.photos],
  )
  useEffect(
    () => () => photoUrls.forEach((url) => URL.revokeObjectURL(url)),
    [photoUrls],
  )

  const number = (
    key:
      | 'areaSize'
      | 'propertyAge'
      | 'price'
      | 'income'
      | 'monthlyIncome'
      | 'requestYear'
      | 'requiredYear',
  ) => ({
    inputMode: 'numeric' as const,
    value: form[key],
    error: errors[key],
    onChange: (event: React.ChangeEvent<HTMLInputElement>) =>
      set(key, digits(event.target.value)),
  })

  return (
    <>
      <div className="mx-auto flex w-full max-w-275 flex-col gap-5 px-5 pb-10">
        {step === 'form' ? (
          <>
            {free && (
              <p className="flex items-center gap-3 rounded-lg bg-tag px-4 py-3">
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-ink">
                    {t('forms.ad.haveFree')}
                  </span>
                  <span className="text-xs font-medium text-muted">
                    {free.subtitle}
                  </span>
                </span>
              </p>
            )}

            <FormCard title={t('forms.ad.type')}>
              <RadioRow
                label={t('forms.ad.type')}
                options={TYPES}
                value={form.type}
                onChange={changeType}
              />
            </FormCard>

            <FormCard title={t('forms.ad.info')}>
              <Row>
                <SelectField
                  label={t('listing.governorate')}
                  placeholder={t('forms.pickGovernorate')}
                  required
                  options={GOVERNORATES}
                  value={form.governorateId}
                  error={errors.governorateId}
                  onChange={(id) => {
                    setForm((current) => ({
                      ...current,
                      governorateId: id,
                      areaId: '',
                    }))
                    setErrors((current) => ({
                      ...current,
                      governorateId: undefined,
                    }))
                  }}
                />
                <SelectField
                  label={t('listing.area')}
                  placeholder={t('forms.pickArea')}
                  required
                  options={areaOptions}
                  value={form.areaId}
                  error={errors.areaId}
                  emptyText={t('forms.pickGovernorateFirst')}
                  onChange={(id) => set('areaId', id)}
                />
              </Row>
              <MapPickerField
                label={t('forms.ad.mapLocation')}
                placeholder={t('forms.ad.setOnMap')}
                required
                value={form.coords}
                error={errors.coords}
                onChange={(coords) => set('coords', coords)}
              />
              <Row>
                <SelectField
                  label={t('forms.ad.category')}
                  placeholder={t('forms.ad.pickCategory')}
                  required
                  options={categoriesOf(form.type)}
                  value={form.category}
                  error={errors.category}
                  onChange={(id) => set('category', id)}
                />
                <TextField
                  label={t('forms.ad.size')}
                  placeholder={t('forms.ad.sizePlaceholder')}
                  required
                  {...number('areaSize')}
                />
              </Row>
              {exchange ? (
                <Row>
                  <TextField
                    label={t('forms.ad.requestYear')}
                    placeholder="2020"
                    required
                    {...number('requestYear')}
                  />
                  <TextField
                    label={t('forms.ad.requiredYear')}
                    placeholder="2023"
                    required
                    {...number('requiredYear')}
                  />
                </Row>
              ) : (
                <Row>
                  {fields.propertyAge && (
                    <TextField
                      label={t('forms.ad.age')}
                      placeholder={t('forms.ad.inYears')}
                      {...number('propertyAge')}
                    />
                  )}
                  <TextField
                    label={t('forms.ad.automatedNumber')}
                    placeholder="76895409"
                    inputMode="numeric"
                    value={form.automatedNumber}
                    onChange={(event) =>
                      set('automatedNumber', digits(event.target.value))
                    }
                  />
                </Row>
              )}
              {(fields.rooms ||
                fields.baths ||
                fields.floors ||
                fields.floorNumber ||
                fields.apartments ||
                fields.units) && (
                <div className="grid gap-5 sm:grid-cols-3">
                  {fields.rooms && (
                    <Stepper
                      label={t('forms.ad.rooms')}
                      value={form.beds}
                      onChange={(value) => set('beds', value)}
                    />
                  )}
                  {fields.baths && (
                    <Stepper
                      label={t('forms.ad.baths')}
                      value={form.baths}
                      onChange={(value) => set('baths', value)}
                    />
                  )}
                  {fields.floors && (
                    <Stepper
                      label={t('forms.ad.floors')}
                      value={form.floors}
                      onChange={(value) => set('floors', value)}
                    />
                  )}
                  {fields.floorNumber && (
                    <Stepper
                      label={t('forms.ad.floorNumber')}
                      max={60}
                      value={form.floorNumber}
                      onChange={(value) => set('floorNumber', value)}
                    />
                  )}
                  {fields.apartments && (
                    <Stepper
                      label={t('forms.ad.apartments')}
                      max={200}
                      value={form.apartmentsCount}
                      onChange={(value) => set('apartmentsCount', value)}
                    />
                  )}
                  {fields.units && (
                    <Stepper
                      label={t('forms.ad.units')}
                      max={500}
                      value={form.unitsCount}
                      onChange={(value) => set('unitsCount', value)}
                    />
                  )}
                </div>
              )}
              {fields.apartments && (
                <Row>
                  <SelectField
                    label={t('forms.ad.rentalStatus')}
                    placeholder={t('forms.ad.pickRentalStatus')}
                    options={RENTAL_STATUSES.map((label) => ({
                      id: label,
                      label,
                    }))}
                    value={form.rentalStatus}
                    onChange={(value) => set('rentalStatus', value)}
                  />
                  {buildingIncome && (
                    <TextField
                      label={t('forms.ad.income')}
                      placeholder={t('forms.inKwd')}
                      {...number('income')}
                    />
                  )}
                </Row>
              )}
              {fields.landUse && (
                <Row>
                  <SelectField
                    label={t('forms.ad.landUse')}
                    placeholder={t('forms.ad.landUsePlaceholder')}
                    options={LAND_USES}
                    value={form.landUse}
                    onChange={(value) => set('landUse', value)}
                  />
                  {/* An exchange ad asks for حالة التخصيص with its details */}
                  {!exchange && (
                    <TextField
                      label={t('forms.ad.allocation')}
                      placeholder={t('forms.ad.allocationPlaceholder')}
                      value={form.allocationStatus}
                      onChange={(event) =>
                        set('allocationStatus', event.target.value)
                      }
                    />
                  )}
                </Row>
              )}
              {fields.units && (
                <TextField
                  label={t('forms.ad.monthlyIncome')}
                  placeholder={t('forms.inKwd')}
                  {...number('monthlyIncome')}
                />
              )}
              {fields.farm && (
                <div className="flex flex-col gap-3">
                  <Toggle
                    label={t('forms.ad.cultivated')}
                    checked={form.isCultivated}
                    onChange={(checked) => set('isCultivated', checked)}
                  />
                  <Toggle
                    label={t('forms.ad.built')}
                    checked={form.isBuilt}
                    onChange={(checked) => set('isBuilt', checked)}
                  />
                </div>
              )}
              <MultiSelectField
                label={t('forms.ad.features')}
                placeholder={t('forms.ad.featuresPlaceholder')}
                options={featureOptions}
                value={form.features}
                onChange={(ids) => set('features', ids)}
              />
            </FormCard>

            <FormCard title={t('forms.ad.priceAndDetails')}>
              <div className="flex flex-col gap-3">
                {priceRequired ? (
                  <TextField
                    label={
                      form.type === 'RENT'
                        ? t('forms.ad.monthlyRent')
                        : t('forms.ad.price')
                    }
                    placeholder={t('forms.inKwd')}
                    required
                    {...number('price')}
                  />
                ) : (
                  <>
                    <Toggle
                      label={
                        form.type === 'RENT'
                          ? t('forms.ad.monthlyRent')
                          : t('forms.ad.price')
                      }
                      checked={form.showPrice}
                      onChange={(checked) => set('showPrice', checked)}
                    />
                    {form.showPrice && (
                      <TextField
                        label=""
                        aria-label={t('forms.ad.price')}
                        placeholder={t('forms.inKwd')}
                        {...number('price')}
                      />
                    )}
                  </>
                )}
                <p className="text-xs leading-normal font-medium text-muted">
                  {t('forms.ad.priceRule')}
                </p>
              </div>
              {form.type === 'SALE' && (
                <div className="flex flex-col gap-3">
                  <Toggle
                    label={t('forms.ad.income')}
                    checked={form.showIncome}
                    onChange={(checked) => set('showIncome', checked)}
                  />
                  {form.showIncome && (
                    <TextField
                      label=""
                      aria-label={t('forms.ad.income')}
                      placeholder={t('forms.inKwd')}
                      {...number('income')}
                    />
                  )}
                </div>
              )}
              <TextField
                label={t('auth.business.phone')}
                placeholder="99994496"
                inputMode="tel"
                dir="ltr"
                style={{ textAlign: startAlign }}
                required
                value={form.phone}
                error={errors.phone}
                icon={
                  <span dir="ltr" className="shrink-0 text-sm text-muted">
                    +965
                  </span>
                }
                onChange={(event) => set('phone', event.target.value)}
              />
              {form.type === 'RENT' && (
                <>
                  <TextBlock
                    label={t('forms.ad.expenses')}
                    placeholder={t('forms.ad.expensesPlaceholder')}
                    value={form.additionalExpenses}
                    onChange={(value) => set('additionalExpenses', value)}
                  />
                  <TextBlock
                    label={t('forms.ad.rentTerms')}
                    placeholder={t('forms.ad.rentTermsPlaceholder')}
                    value={form.rentConditions}
                    onChange={(value) => set('rentConditions', value)}
                  />
                </>
              )}
              {exchange && (
                <TextBlock
                  label={t('forms.ad.allocation')}
                  placeholder={t('forms.ad.allocationWrite')}
                  value={form.allocationStatus}
                  onChange={(value) => set('allocationStatus', value)}
                />
              )}
              <TextBlock
                label={t('forms.ad.details')}
                placeholder={t('forms.ad.detailsPlaceholder')}
                required
                value={form.description}
                error={errors.description}
                onChange={(value) => set('description', value)}
              />

              {options && options.length > 0 && (
                <div className="flex flex-col gap-3">
                  <span className="text-sm font-medium tracking-[-0.408px] text-ink">
                    {t('forms.ad.pickSlot')}
                  </span>
                  <div
                    role="radiogroup"
                    aria-label={t('forms.ad.slot')}
                    className="grid gap-3 sm:grid-cols-2"
                  >
                    {options.map((option) => {
                      const selected = option.slotId === form.slotId
                      const paid = option.type !== 'FREE_QUOTA'
                      return (
                        <button
                          key={option.slotId}
                          type="button"
                          role="radio"
                          aria-checked={selected}
                          onClick={() => set('slotId', option.slotId)}
                          className={`flex min-h-12 flex-col justify-center gap-0.5 rounded-lg px-4 py-2 text-start ${
                            paid
                              ? 'bg-linear-to-l from-[#FF8D28] to-[#FACC15] ltr:bg-linear-to-r'
                              : 'bg-tag'
                          } ${selected ? 'ring-2 ring-brand ring-offset-2' : ''}`}
                        >
                          <span className="text-sm font-bold text-ink">
                            {option.title}
                          </span>
                          <span className="text-xs font-medium text-ink/70">
                            {option.subtitle}
                          </span>
                        </button>
                      )
                    })}
                  </div>
                </div>
              )}
            </FormCard>

            <FormCard title={t('forms.ad.photos')}>
              <ImagesField
                label={t('forms.ad.propertyPhotos')}
                action={t('auth.business.toUploadPhoto')}
                files={form.photos}
                onChange={(files) => set('photos', files)}
              />
            </FormCard>
          </>
        ) : (
          <FormCard>
            <p className="text-sm font-medium text-ink">
              {t('forms.ad.previewNote')}
            </p>
            <Fact
              label={t('forms.ad.adType')}
              value={term(
                TYPES.find((type) => type.id === form.type)?.label ?? '',
              )}
            />
            <div className="grid gap-5 sm:grid-cols-2">
              <Fact
                label={t('forms.ad.category')}
                value={term(CATEGORY_LABELS[form.category] ?? '')}
              />
              <Fact
                label={t('forms.ad.size')}
                value={t('forms.ad.sizeValue', {
                  size: formatNumber(Number(form.areaSize)),
                })}
              />
              {exchange ? (
                <>
                  <Fact
                    label={t('forms.ad.requestYear')}
                    value={form.requestYear}
                  />
                  <Fact
                    label={t('forms.ad.requiredYear')}
                    value={form.requiredYear}
                  />
                </>
              ) : (
                <>
                  {fields.propertyAge && (
                    <Fact
                      label={t('forms.ad.age')}
                      value={
                        form.propertyAge &&
                        t('forms.ad.ageValue', { age: form.propertyAge })
                      }
                    />
                  )}
                  <Fact
                    label={t('forms.ad.automatedNumber')}
                    value={form.automatedNumber}
                  />
                </>
              )}
              {fields.rooms && (
                <Fact label={t('forms.ad.rooms')} value={form.beds} />
              )}
              {fields.baths && (
                <Fact label={t('forms.ad.baths')} value={form.baths} />
              )}
              {fields.floors && (
                <Fact label={t('forms.ad.floors')} value={form.floors} />
              )}
              {fields.floorNumber && (
                <Fact
                  label={t('forms.ad.floorNumber')}
                  value={
                    form.floorNumber === 0
                      ? t('forms.ad.ground')
                      : form.floorNumber
                  }
                />
              )}
              {fields.apartments && (
                <>
                  <Fact
                    label={t('forms.ad.apartments')}
                    value={form.apartmentsCount || null}
                  />
                  <Fact
                    label={t('forms.ad.rentalStatus')}
                    value={term(form.rentalStatus)}
                  />
                </>
              )}
              {fields.landUse && (
                <>
                  <Fact
                    label={t('forms.ad.landUse')}
                    value={term(landUseLabel(form.landUse) ?? '')}
                  />
                  {!exchange && (
                    <Fact
                      label={t('forms.ad.allocation')}
                      value={form.allocationStatus}
                    />
                  )}
                </>
              )}
              {fields.units && (
                <>
                  <Fact
                    label={t('forms.ad.units')}
                    value={form.unitsCount || null}
                  />
                  <Fact
                    label={t('forms.ad.monthlyIncome')}
                    value={
                      form.monthlyIncome &&
                      t('property.money', {
                        value: formatNumber(Number(form.monthlyIncome)),
                      })
                    }
                  />
                </>
              )}
              {fields.farm && (
                <>
                  <Fact
                    label={t('forms.ad.cultivated')}
                    value={form.isCultivated ? t('common.yes') : t('common.no')}
                  />
                  <Fact
                    label={t('forms.ad.built')}
                    value={form.isBuilt ? t('common.yes') : t('common.no')}
                  />
                </>
              )}
              <Fact
                label={
                  form.type === 'RENT'
                    ? t('forms.ad.monthlyRent')
                    : t('forms.ad.price')
                }
                value={
                  showPrice
                    ? t('property.money', {
                        value: formatNumber(Number(form.price)),
                      })
                    : t('forms.ad.notShown')
                }
              />
              {((form.type === 'SALE' && form.showIncome) ||
                buildingIncome) && (
                <Fact
                  label={t('forms.ad.income')}
                  value={
                    form.income &&
                    t('property.money', {
                      value: formatNumber(Number(form.income)),
                    })
                  }
                />
              )}
              <Fact
                label={t('forms.ad.features')}
                value={term(
                  featureOptions
                    .filter((feature) => form.features.includes(feature.id))
                    .map((feature) => feature.label)
                    .join('، '), // i18n-ok: Arabic comma, term() makes it ", "
                )}
              />
              <Fact label={t('auth.business.phone')} value={form.phone} />
            </div>
            <Fact label={t('forms.ad.location')} value={term(location)} />
            <Fact
              label={t('forms.ad.expenses')}
              value={form.type === 'RENT' ? form.additionalExpenses : ''}
            />
            <Fact
              label={t('forms.ad.rentTerms')}
              value={form.type === 'RENT' ? form.rentConditions : ''}
            />
            <Fact
              label={t('forms.ad.allocation')}
              value={exchange ? form.allocationStatus : ''}
            />
            <Fact label={t('forms.ad.details')} value={form.description} />
            <Fact
              label={t('forms.ad.adType')}
              value={
                options?.find((option) => option.slotId === form.slotId)?.title
              }
            />
            {photoUrls.length > 0 && (
              <div className="flex flex-col gap-2">
                <span className="text-sm font-medium text-muted">
                  {t('forms.ad.photos')}
                </span>
                <div className="flex flex-wrap gap-3">
                  {photoUrls.map((url) => (
                    // eslint-disable-next-line @next/next/no-img-element -- a local preview
                    <img
                      key={url}
                      src={url}
                      alt=""
                      className="h-27.5 w-37.5 rounded-md object-cover"
                    />
                  ))}
                </div>
              </div>
            )}
            {/* «أنا مالك العقار» (Ministry of Commerce, December 2024):
                required for an individual to publish, shown on the ad */}
            {individual && (
              <label className="flex cursor-pointer items-start gap-3 rounded-lg border border-line bg-surface p-4">
                <input
                  type="checkbox"
                  checked={form.isOwner}
                  onChange={(event) => {
                    set('isOwner', event.target.checked)
                    if (event.target.checked) setError('')
                  }}
                  className="mt-1 h-4.5 w-4.5 shrink-0 accent-brand"
                />
                <span className="flex flex-col gap-0.5">
                  <span className="text-sm font-bold text-ink">
                    {t('forms.ad.iAmOwner')}
                  </span>
                  <span className="text-xs leading-normal font-medium text-muted">
                    {t('forms.ad.ownerText')}
                  </span>
                </span>
              </label>
            )}
          </FormCard>
        )}
        <FormError message={error} />
      </div>

      <FormFooter>
        <div className="flex items-center gap-3">
          {step === 'form' ? (
            <button
              type="button"
              onClick={preview}
              disabled={busy !== null}
              className={SOLID_BUTTON}
            >
              {t('forms.ad.previewPublish')}
            </button>
          ) : (
            <button
              type="button"
              onClick={() => send(false)}
              disabled={busy !== null}
              className={SOLID_BUTTON}
            >
              {busy === 'publish'
                ? t('forms.ad.publishing')
                : t('forms.ad.publish')}
            </button>
          )}
          <button
            type="button"
            onClick={() => send(true)}
            disabled={busy !== null}
            className={OUTLINE_BUTTON}
          >
            {busy === 'draft' ? t('forms.saving') : t('forms.ad.saveDraft')}
          </button>
        </div>
        <button
          type="button"
          onClick={() => (step === 'preview' ? goTo('form') : router.back())}
          disabled={busy !== null}
          className={OUTLINE_BUTTON}
        >
          {step === 'preview' ? t('forms.ad.edit') : t('common.cancel')}
        </button>
      </FormFooter>

      <Toast text={toast} onDone={clearToast} />

      <SuccessDialog
        open={publishedId !== null}
        title={t('forms.ad.added')}
        text={t('forms.ad.addedText')}
        action={t('forms.ad.viewAd')}
        onAction={() => router.push(`/properties/${publishedId}`)}
        secondary={{
          label: t('forms.backHome'),
          onAction: () => router.push('/'),
        }}
      />

      <Modal
        open={outOfAds}
        onClose={() => setOutOfAds(false)}
        labelledBy="out-of-ads-title"
        className="max-w-110"
      >
        <div className="flex flex-col items-center gap-6 p-6 text-center">
          <span className="flex h-16 w-16 items-center justify-center rounded-full bg-surface">
            <Image
              src="/landing/modal-warning.svg"
              alt=""
              width={28}
              height={28}
            />
          </span>
          <div className="flex flex-col gap-3">
            <h2 id="out-of-ads-title" className="text-lg font-bold text-ink">
              {t('forms.ad.outTitle')}
            </h2>
            <p className="text-[15px] leading-normal font-medium text-muted">
              {t('forms.ad.outText')}
            </p>
          </div>
          <div className="flex w-full gap-3">
            <button
              type="button"
              onClick={() => router.push('/#app')}
              className="flex h-12 flex-1 items-center justify-center rounded-3xl bg-brand text-sm font-bold text-white transition hover:bg-brand-dark"
            >
              {t('forms.ad.seePackages')}
            </button>
            <button
              type="button"
              onClick={() => setOutOfAds(false)}
              className="flex h-12 flex-1 items-center justify-center rounded-3xl border border-[#E2E8F0] bg-white text-sm font-bold text-ink"
            >
              {t('common.cancel')}
            </button>
          </div>
        </div>
      </Modal>
    </>
  )
}
