'use client'

import { Link, useRouter } from '@/i18n/navigation'
import { useState } from 'react'

import {
  BackLink,
  FormError,
  PasswordField,
  PrimaryButton,
  StepHeading,
  TextField,
} from '@/components/auth/fields'
import OtpStep from '@/components/auth/OtpStep'
import SuccessDialog from '@/components/auth/SuccessDialog'
import {
  cleanIdentifier,
  errorMessage,
  isEmail,
  isPhone,
  requestPasswordCode,
  resetPassword,
  verifyPasswordCode,
} from '@/lib/auth'
import { LOGIN_PATH } from '@/lib/siteLinks'
import { useStartAlign, useT } from '@/i18n/client'

function BackToLogin() {
  const t = useT()
  return (
    <p className="flex h-11.5 items-center justify-center gap-1 text-sm tracking-[-0.408px] text-ink">
      {t('auth.forgot.remembered')}
      <Link href={LOGIN_PATH} className="font-bold">
        {t('common.signIn')}
      </Link>
    </p>
  )
}

/**
 * A forgotten password in three steps: where to send the code, the code,
 * then the new password.
 */
export default function ForgotPasswordPage() {
  const t = useT()
  const startAlign = useStartAlign()
  const router = useRouter()
  const [step, setStep] = useState<'identifier' | 'code' | 'password'>(
    'identifier',
  )
  const [identifier, setIdentifier] = useState('')
  const [resetToken, setResetToken] = useState('')
  const [password, setPassword] = useState('')
  const [confirm, setConfirm] = useState('')
  const [fieldError, setFieldError] = useState('')
  const [confirmError, setConfirmError] = useState('')
  const [error, setError] = useState('')
  const [loading, setLoading] = useState(false)
  const [done, setDone] = useState(false)

  const cleaned = cleanIdentifier(identifier)

  const sendCode = async (event: React.FormEvent) => {
    event.preventDefault()
    if (!isEmail(cleaned) && !isPhone(cleaned)) {
      setFieldError(t('auth.invalidIdentifier'))
      return
    }
    setLoading(true)
    setFieldError('')
    try {
      await requestPasswordCode(cleaned)
      setStep('code')
    } catch (err) {
      setFieldError(errorMessage(err, t('auth.forgot.notFound')))
    } finally {
      setLoading(false)
    }
  }

  const savePassword = async (event: React.FormEvent) => {
    event.preventDefault()
    setFieldError(password.length < 8 ? t('auth.passwordMin8') : '')
    setConfirmError(confirm !== password ? t('auth.passwordMismatch') : '')
    if (password.length < 8 || confirm !== password) return

    setLoading(true)
    setError('')
    try {
      await resetPassword(resetToken, password)
      setDone(true)
    } catch (err) {
      setError(errorMessage(err, t('auth.forgot.failed')))
    } finally {
      setLoading(false)
    }
  }

  if (step === 'code') {
    return (
      <OtpStep
        identifier={cleaned}
        onBack={() => setStep('identifier')}
        onVerify={async (code) => {
          setResetToken(await verifyPasswordCode(cleaned, code))
          setFieldError('')
          setStep('password')
        }}
        onResend={() => requestPasswordCode(cleaned)}
        footer={<BackToLogin />}
      />
    )
  }

  if (step === 'password') {
    return (
      <>
        <form
          onSubmit={savePassword}
          noValidate
          className="flex w-full flex-col items-center gap-8"
        >
          <BackLink onClick={() => setStep('identifier')} />
          <StepHeading
            title={t('auth.forgot.newTitle')}
            text={t('auth.forgot.newText')}
          />
          <div className="flex w-full flex-col gap-6">
            <PasswordField
              label={t('auth.forgot.newPassword')}
              placeholder="**************"
              autoComplete="new-password"
              required
              value={password}
              error={fieldError}
              onChange={(event) => setPassword(event.target.value)}
            />
            <PasswordField
              label={t('auth.confirmPassword')}
              placeholder="**************"
              autoComplete="new-password"
              required
              value={confirm}
              error={confirmError}
              onChange={(event) => setConfirm(event.target.value)}
            />
          </div>
          <FormError message={error} />
          <div className="flex w-full flex-col gap-2">
            <PrimaryButton loading={loading}>
              {t('auth.forgot.change')}
            </PrimaryButton>
            <Link
              href={LOGIN_PATH}
              className="flex h-11.5 items-center justify-center text-sm font-bold text-brand"
            >
              {t('auth.forgot.skip')}
            </Link>
          </div>
        </form>
        <SuccessDialog
          open={done}
          title={t('auth.forgot.done')}
          text={t('auth.forgot.doneText')}
          action={t('common.signIn')}
          onAction={() => router.push(LOGIN_PATH)}
        />
      </>
    )
  }

  return (
    <form
      onSubmit={sendCode}
      noValidate
      className="flex w-full flex-col items-center gap-8"
    >
      <BackLink href={LOGIN_PATH} />
      <StepHeading
        title={t('auth.forgot.title')}
        text={t('auth.forgot.text')}
      />
      <div className="w-full">
        <TextField
          label={t('auth.phoneOrEmail')}
          placeholder="alisalem@gmail.com"
          autoComplete="username"
          dir="ltr"
          style={{ textAlign: startAlign }}
          value={identifier}
          error={fieldError}
          onChange={(event) => setIdentifier(event.target.value)}
        />
      </div>
      <div className="flex w-full flex-col gap-2">
        <PrimaryButton loading={loading}>{t('auth.forgot.send')}</PrimaryButton>
        <BackToLogin />
      </div>
    </form>
  )
}
