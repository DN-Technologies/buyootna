'use client'

import { useRouter } from '@/i18n/navigation'
import { useEffect, useState } from 'react'

import { FormError, TextField } from '@/components/auth/fields'
import SuccessDialog from '@/components/auth/SuccessDialog'
import {
  FormCard,
  FormFooter,
  MultiSelectField,
  OUTLINE_BUTTON,
  RadioRow,
  Row,
  SelectField,
  SOLID_BUTTON,
  Stepper,
} from '@/components/forms/controls'
import { createAlert, getFeatures, type FeatureOption } from '@/lib/account'
import { errorMessage } from '@/lib/auth'
import { categoriesFor } from '@/lib/categories'
import { AREAS, GOVERNORATES } from '@/lib/locations'
import type { ListingType } from '@/lib/types'
import { useT } from '@/i18n/client'

const TYPES: { id: ListingType; label: string }[] = [
  // Shown through term()
  { id: 'SALE', label: 'بيع' }, // i18n-ok: data label
  { id: 'RENT', label: 'إيجار' }, // i18n-ok: data label
  { id: 'EXCHANGE', label: 'بدل' }, // i18n-ok: data label
]

const digits = (text: string) => text.replace(/[^\d]/g, '')
const isYear = (text: string) => /^(19|20)\d{2}$/.test(text)

/**
 * A standing search: tells the account when an ad matching it is posted.
 * What can be asked for follows the kind of deal.
 */
export default function AlertForm() {
  const t = useT()
  const router = useRouter()
  const [type, setType] = useState<ListingType>('SALE')
  const [governorateId, setGovernorateId] = useState('')
  const [areaId, setAreaId] = useState('')
  const [category, setCategory] = useState('')
  const [price, setPrice] = useState('')
  const [areaSize, setAreaSize] = useState('')
  const [requestYear, setRequestYear] = useState('')
  const [requiredYear, setRequiredYear] = useState('')
  const [rooms, setRooms] = useState(0)
  const [baths, setBaths] = useState(0)
  const [floors, setFloors] = useState(0)
  const [amenities, setAmenities] = useState<string[]>([])
  const [features, setFeatures] = useState<Record<
    ListingType,
    FeatureOption[]
  > | null>(null)
  const [fieldError, setFieldError] = useState<{
    governorate?: string
    year?: string
  }>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  useEffect(() => {
    getFeatures()
      .then(setFeatures)
      .catch(() => {})
  }, [])

  const exchange = type === 'EXCHANGE'
  const categoryOptions = categoriesFor(type)

  const changeType = (next: ListingType) => {
    setType(next)
    setAmenities([])
    if (!categoriesFor(next).some((option) => option.id === category))
      setCategory('')
  }

  const submit = async () => {
    const found = {
      governorate: governorateId
        ? undefined
        : t('forms.ad.governorateRequired'),
      year:
        exchange &&
        [requestYear, requiredYear].some((year) => year && !isYear(year))
          ? t('forms.ad.validYear')
          : undefined,
    }
    setFieldError(found)
    if (found.governorate || found.year) return

    setLoading(true)
    setError('')
    try {
      await createAlert({
        type: 'PROPERTIES',
        operationType: type,
        governorateId,
        areaId: areaId || undefined,
        categoryId: category || undefined,
        price: type === 'SALE' && price ? Number(price) : undefined,
        rentValue: type === 'RENT' && price ? Number(price) : undefined,
        areaSize: !exchange && areaSize ? Number(areaSize) : undefined,
        requestYear: exchange && requestYear ? Number(requestYear) : undefined,
        requiredYear:
          exchange && requiredYear ? Number(requiredYear) : undefined,
        rooms: exchange && rooms > 0 ? rooms : undefined,
        baths: exchange && baths > 0 ? baths : undefined,
        floors: exchange && floors > 0 ? floors : undefined,
        amenities: amenities.length ? amenities : undefined,
      })
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, t('forms.alert.failed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-5 pb-10">
        <p className="text-sm font-medium text-ink">{t('forms.alert.intro')}</p>

        <FormCard title={t('forms.alert.deal')}>
          <RadioRow
            label={t('forms.alert.deal')}
            options={TYPES}
            value={type}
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
              value={governorateId}
              error={fieldError.governorate}
              onChange={(id) => {
                setGovernorateId(id)
                setAreaId('')
                setFieldError((current) => ({
                  ...current,
                  governorate: undefined,
                }))
              }}
            />
            <SelectField
              label={t('listing.area')}
              placeholder={t('forms.pickArea')}
              options={AREAS[governorateId] ?? []}
              value={areaId}
              emptyText={t('forms.pickGovernorateFirst')}
              onChange={setAreaId}
            />
          </Row>
          {exchange && (
            <Row>
              <TextField
                label={t('forms.ad.requestYear')}
                placeholder="2020"
                inputMode="numeric"
                value={requestYear}
                error={fieldError.year}
                onChange={(event) => setRequestYear(digits(event.target.value))}
              />
              <TextField
                label={t('forms.ad.requiredYear')}
                placeholder="2023"
                inputMode="numeric"
                value={requiredYear}
                onChange={(event) =>
                  setRequiredYear(digits(event.target.value))
                }
              />
            </Row>
          )}
          <SelectField
            label={t('forms.ad.category')}
            placeholder={t('forms.ad.pickCategory')}
            options={categoryOptions}
            value={category}
            onChange={setCategory}
          />
          {/* Zero means any number */}
          {exchange ? (
            <div className="grid gap-5 sm:grid-cols-3">
              <Stepper
                label={t('forms.ad.rooms')}
                value={rooms}
                onChange={setRooms}
              />
              <Stepper
                label={t('forms.ad.baths')}
                value={baths}
                onChange={setBaths}
              />
              <Stepper
                label={t('forms.ad.floors')}
                value={floors}
                onChange={setFloors}
              />
            </div>
          ) : (
            <Row>
              <TextField
                label={
                  type === 'RENT' ? t('forms.alert.rent') : t('forms.ad.price')
                }
                placeholder={t('forms.inKwd')}
                inputMode="numeric"
                value={price}
                onChange={(event) => setPrice(digits(event.target.value))}
              />
              <TextField
                label={t('forms.ad.size')}
                placeholder={t('forms.ad.sizePlaceholder')}
                inputMode="numeric"
                value={areaSize}
                onChange={(event) => setAreaSize(digits(event.target.value))}
              />
            </Row>
          )}
          <MultiSelectField
            label={t('forms.ad.features')}
            placeholder={t('forms.ad.featuresPlaceholder')}
            options={features?.[type] ?? []}
            value={amenities}
            onChange={setAmenities}
          />
        </FormCard>
        <FormError message={error} />
      </div>

      <FormFooter>
        <button
          type="button"
          onClick={submit}
          disabled={loading}
          className={SOLID_BUTTON}
        >
          {loading ? t('forms.alert.adding') : t('pages.newAlert.title')}
        </button>
        <button
          type="button"
          onClick={() => router.back()}
          disabled={loading}
          className={OUTLINE_BUTTON}
        >
          {t('common.cancel')}
        </button>
      </FormFooter>

      <SuccessDialog
        open={done}
        title={t('forms.alert.done')}
        text={t('forms.alert.doneText')}
        action={t('forms.alert.viewMine')}
        onAction={() => router.push('/activity')}
        secondary={{
          label: t('forms.backHome'),
          onAction: () => router.push('/'),
        }}
      />
    </>
  )
}
