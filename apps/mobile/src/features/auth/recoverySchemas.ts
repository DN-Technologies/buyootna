import { z } from 'zod';

import { t } from '@/shared/i18n';

export const requestOtpSchema = z.object({
  identifier: z
    .string({ message: t('auth.validation.required') })
    .min(1, t('auth.validation.required')),
});

export const verifyOtpSchema = z.object({
  otp: z.string().length(6, t('auth.validation.otpLength')),
});

export const resetPasswordSchema = z
  .object({
    password: z
      .string({ message: t('auth.validation.passwordRequired') })
      .min(8, t('auth.validation.atLeast8')),
    confirmPassword: z.string({ message: t('auth.validation.confirmRequired') }),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('auth.validation.passwordsMismatch'),
    path: ['confirmPassword'],
  });

export type RequestOtpValues = z.infer<typeof requestOtpSchema>;
export type VerifyOtpValues = z.infer<typeof verifyOtpSchema>;
export type ResetPasswordValues = z.infer<typeof resetPasswordSchema>;
