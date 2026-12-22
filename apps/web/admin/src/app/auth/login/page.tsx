'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { api } from '@/lib/api'
import { saveSession, StoredUser } from '@/lib/auth'
import { errorCode, PortalSession, startPortalSession } from '@/lib/admin-two-step'
import { AdminLoginForm } from '@/components/AdminLoginForm'
import { TwoStepCodeForm } from '@/components/TwoStepCodeForm'
import { BuyootnaFullLogo } from '@/components/BuyootnaLogo'

interface PendingSignIn {
  appToken: string
  user: StoredUser
  rememberMe: boolean
}

export default function LoginPage() {
  const router = useRouter()
  // Password accepted, 2-step code still to come
  const [pending, setPending] = useState<PendingSignIn | null>(null)

  // The portal keeps only its own 8-hour token, never the app's 7-day one
  const finish = (session: PortalSession, user: StoredUser, rememberMe: boolean) => {
    saveSession(session.access_token, user, rememberMe)
    router.push(session.twoStepRequired && !session.twoStep ? '/auth/two-step' : '/')
  }

  const handleLogin = async (data: {
    identifier: string
    password: string
    rememberMe: boolean
  }) => {
    const res = await api.post('/auth/login', {
      identifier: data.identifier,
      password: data.password,
    })

    const { access_token: accessToken, user } = res.data ?? {}

    if (!accessToken || !user) {
      throw new Error('تعذر تسجيل الدخول. يرجى المحاولة مرة أخرى.')
    }

    if (!user.isAdmin) {
      throw new Error('هذا الحساب لا يملك صلاحية الوصول إلى لوحة التحكم')
    }

    try {
      finish(await startPortalSession(accessToken), user, data.rememberMe)
    } catch (err) {
      if (errorCode(err) === 'ADMIN_TWO_STEP_CODE_NEEDED') {
        setPending({ appToken: accessToken, user, rememberMe: data.rememberMe })
        return
      }
      throw err
    }
  }

  const handleCode = async (code: string) => {
    if (!pending) return
    finish(await startPortalSession(pending.appToken, code), pending.user, pending.rememberMe)
  }

  return (
    <div
      className="min-h-screen w-full flex bg-[#FFFFFF] font-sans text-right"
      dir="rtl"
    >
      {/* ── Right Panel: Login Form (White Background) ── */}
      <div className="flex-1 flex flex-col justify-center items-center px-6 py-12 lg:px-16 bg-[#FFFFFF]">
        {pending ? (
          <TwoStepCodeForm onSubmit={handleCode} onBackToLogin={() => setPending(null)} />
        ) : (
          <AdminLoginForm
            onSubmit={handleLogin}
            onForgotPasswordClick={() => router.push('/auth/forgot-password')}
          />
        )}
      </div>

      {/* ── Left Panel: Large Branding Banner (#15304D) ── */}
      <div className="hidden lg:flex w-1/2 bg-primary items-center justify-center relative overflow-hidden">
        <div className="relative z-10 flex items-center justify-center p-12">
          <BuyootnaFullLogo className="w-70 h-auto" fill="#FFFFFF" />
        </div>
      </div>
    </div>
  )
}
