'use client'

import { useRouter } from '@/i18n/navigation'
import { useState } from 'react'

import AuthTabs from '@/components/auth/AuthTabs'
import {
  AuthMark,
  Checkbox,
  FormError,
  PasswordField,
  PrimaryButton,
  TextField,
} from '@/components/auth/fields'
import OtpStep from '@/components/auth/OtpStep'
import SuccessDialog from '@/components/auth/SuccessDialog'
import {
  cleanIdentifier,
  errorMessage,
  isEmail,
  isPhone,
  registerIndividual,
  verifySignupCode,
} from '@/lib/auth'
import { useStartAlign, useT } from '@/i18n/client'

type Errors = Partial<Record<'name' | 'identifier' | 'password', string>>

/**
 * An individual's sign-up: name, phone or email and a password, then the
 * code sent to that phone or email, then the welcome dialog.
 */
export default function IndividualSignup() {
  const t = useT()
  const startAlign = useStartAlign()
  const router = useRouter()
  const [step, setStep] = useState<'form' | 'code'>('form')
  const [name, setName] = useState('')
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [remember, setRemember] = useState(false)
  const [errors, setErrors] = useState<Errors>({})
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const cleaned = cleanIdentifier(identifier)

  // The same rules the API applies, checked before the request
  const validate = (): Errors => {
    const found: Errors = {}
    const trimmed = name.trim()
    if (trimmed.length < 2) found.name = t('auth.individual.nameMin')
    else if (trimmed.length > 32) found.name = t('auth.individual.nameMax')
    if (!isEmail(cleaned) && !isPhone(cleaned)) {
      found.identifier = t('auth.invalidIdentifier')
    }
    if (password.length < 6) {
      found.password = t('auth.passwordMin6')
    }
    return found
  }

  const submit = async (event: React.FormEvent) => {
    event.preventDefault()
    const found = validate()
    setErrors(found)
    if (Object.keys(found).length > 0) return

    setLoading(true)
    setError('')
    try {
      await registerIndividual({ name, identifier, password })
      setStep('code')
    } catch (err) {
      setError(errorMessage(err, t('auth.signupFailed')))
    } finally {
      setLoading(false)
    }
  }

  if (step === 'code') {
    return (
      <>
        <OtpStep
          identifier={cleaned}
          onBack={() => setStep('form')}
          onVerify={async (code) => {
            await verifySignupCode(cleaned, code, remember)
            setDone(true)
          }}
          onResend={() => registerIndividual({ name, identifier, password })}
        />
        <SuccessDialog
          open={done}
          title={t('auth.created')}
          text={t('auth.individual.welcome')}
          action={t('auth.startExploring')}
          onAction={() => router.push('/')}
        />
      </>
    )
  }

  return (
    <>
      <div className="flex w-full flex-col items-center gap-4">
        <AuthMark />
        <AuthTabs active="signup" />
      </div>

      <form onSubmit={submit} noValidate className="flex w-full flex-col gap-8">
        <div className="flex flex-col gap-6">
          <TextField
            label={t('auth.individual.name')}
            placeholder={t('auth.individual.namePlaceholder')}
            autoComplete="name"
            required
            value={name}
            error={errors.name}
            onChange={(event) => setName(event.target.value)}
          />
          <TextField
            label={t('auth.phoneOrEmail')}
            placeholder="alisalem@gmail.com"
            autoComplete="username"
            dir="ltr"
            style={{ textAlign: startAlign }}
            required
            value={identifier}
            error={errors.identifier}
            onChange={(event) => setIdentifier(event.target.value)}
          />
          <div className="flex flex-col gap-1.5">
            <PasswordField
              label={t('auth.password')}
              placeholder="**************"
              autoComplete="new-password"
              required
              value={password}
              error={errors.password}
              onChange={(event) => setPassword(event.target.value)}
            />
            <Checkbox
              label={t('auth.rememberMe')}
              checked={remember}
              onChange={setRemember}
            />
          </div>
        </div>

        <FormError message={error} />
        <PrimaryButton loading={loading}>{t('common.signUp')}</PrimaryButton>
      </form>
    </>
  )
}
