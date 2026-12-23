'use client'

import { useRouter } from '@/i18n/navigation'
import { useState } from 'react'

import { Field, FormError, TextField } from '@/components/auth/fields'
import SuccessDialog from '@/components/auth/SuccessDialog'
import {
  FormCard,
  FormFooter,
  Hint,
  ImagesField,
  OUTLINE_BUTTON,
  Row,
  SelectField,
  SOLID_BUTTON,
  TextBlock,
} from '@/components/forms/controls'
import MapPickerField, { type Coords } from '@/components/forms/MapPickerField'
import {
  createQuoteRequest,
  QUOTE_REQUEST_TYPES,
  uploadImages,
} from '@/lib/account'
import { errorMessage } from '@/lib/auth'
import { COMPANY_CATEGORIES } from '@/lib/categories'
import { useT } from '@/i18n/client'

const asChoices = (names: string[]) =>
  names.map((name) => ({ id: name, label: name }))
const digits = (text: string) => text.replace(/[^\d]/g, '')

type Errors = Partial<Record<'specialty' | 'address' | 'description', string>>

/**
 * Asking service companies for a price: what is needed, a budget, where,
 * and photos or plans. Matching companies answer with offers.
 */
export default function QuoteForm() {
  const t = useT()
  const router = useRouter()
  const [specialty, setSpecialty] = useState('')
  const [requestType, setRequestType] = useState('')
  const [priceFrom, setPriceFrom] = useState('')
  const [priceTo, setPriceTo] = useState('')
  const [address, setAddress] = useState('')
  const [coords, setCoords] = useState<Coords | null>(null)
  const [description, setDescription] = useState('')
  const [files, setFiles] = useState<File[]>([])
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const submit = async () => {
    const found: Errors = {}
    if (!specialty) found.specialty = t('forms.quote.specialtyRequired')
    if (!address.trim()) found.address = t('forms.quote.addressRequired')
    if (!description.trim())
      found.description = t('forms.quote.descriptionRequired')
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setLoading(true)
    setError('')
    try {
      const images = await uploadImages(files)
      await createQuoteRequest({
        title: specialty,
        category: specialty,
        offerType: requestType || undefined,
        // Stored as the app writes it
        priceRange:
          priceFrom || priceTo
            ? `${priceFrom || 0} - ${priceTo || 0} د.ك` // i18n-ok: saved data
            : undefined,
        location: address.trim(),
        latitude: coords?.lat,
        longitude: coords?.lng,
        description: description.trim(),
        images,
      })
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, t('forms.quote.failed')))
    } finally {
      setLoading(false)
    }
  }

  return (
    <>
      <div className="mx-auto flex w-full max-w-[1100px] flex-col gap-5 px-5 pb-10">
        <FormCard>
          <Row>
            <SelectField
              label={t('forms.quote.specialty')}
              placeholder={t('forms.quote.specialtyPlaceholder')}
              required
              options={asChoices(COMPANY_CATEGORIES)}
              value={specialty}
              error={errors.specialty}
              onChange={(id) => {
                setSpecialty(id)
                setErrors((current) => ({ ...current, specialty: undefined }))
              }}
            />
            <SelectField
              label={t('forms.quote.serviceType')}
              placeholder={t('forms.quote.serviceTypePlaceholder')}
              options={asChoices(QUOTE_REQUEST_TYPES)}
              value={requestType}
              onChange={setRequestType}
            />
          </Row>

          <div className="flex flex-col gap-3">
            <span className="flex items-center gap-1.5 text-sm font-medium tracking-[-0.408px] text-ink">
              {t('forms.quote.priceRange')}
              <Hint text={t('forms.quote.priceHint')} />
            </span>
            <Row>
              <TextField
                label=""
                aria-label={t('forms.quote.priceFrom')}
                placeholder={t('forms.quote.from')}
                inputMode="numeric"
                value={priceFrom}
                onChange={(event) => setPriceFrom(digits(event.target.value))}
              />
              <TextField
                label=""
                aria-label={t('forms.quote.priceTo')}
                placeholder={t('forms.quote.to')}
                inputMode="numeric"
                value={priceTo}
                onChange={(event) => setPriceTo(digits(event.target.value))}
              />
            </Row>
          </div>

          <Row>
            <TextField
              label={t('forms.quote.address')}
              placeholder={t('forms.quote.addressPlaceholder')}
              required
              value={address}
              error={errors.address}
              onChange={(event) => {
                setAddress(event.target.value)
                setErrors((current) => ({ ...current, address: undefined }))
              }}
            />
            <MapPickerField
              label={t('forms.ad.mapLocation')}
              placeholder={t('forms.quote.mapPlaceholder')}
              value={coords}
              onChange={setCoords}
            />
          </Row>

          <TextBlock
            label={t('forms.quote.description')}
            placeholder={t('forms.quote.descriptionPlaceholder')}
            required
            value={description}
            error={errors.description}
            onChange={(value) => {
              setDescription(value)
              setErrors((current) => ({ ...current, description: undefined }))
            }}
          />

          <Field label="">
            <ImagesField
              label={t('forms.quote.attachments')}
              action={t('forms.quote.toUpload')}
              hint={t('forms.quote.attachmentsHint')}
              files={files}
              onChange={setFiles}
            />
          </Field>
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
          {loading ? t('forms.quote.sending') : t('forms.quote.send')}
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
        title={t('forms.quote.done')}
        text={t('forms.quote.doneText')}
        action={t('forms.quote.followQuotes')}
        onAction={() => router.push('/activity')}
        secondary={{
          label: t('forms.backHome'),
          onAction: () => router.push('/'),
        }}
      />
    </>
  )
}
