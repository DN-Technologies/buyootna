import { z } from 'zod';

import { t } from '@/shared/i18n';
import { NAME_REGEX, NAME_REGEX_MESSAGE } from '@/shared/utils/nameValidation';

// Shared identifier (email or Kuwait phone) shape checks.
// Kept in one place so the signup schema's validation and the signup
// screen's OTP-vs-immediate-login branching never drift out of sync.
const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const KUWAIT_PHONE_REGEX = /^(?:\+?965)?[569]\d{7}$/;

export const isEmailIdentifier = (value: string) => EMAIL_REGEX.test(value);
export const isPhoneIdentifier = (value: string) => KUWAIT_PHONE_REGEX.test(value);

// Login Schema
export const loginSchema = z.object({
  // Changed from "email" to "identifier" to handle both
  identifier: z
    .string({ message: t('auth.validation.required') })
    .min(1, t('auth.validation.required'))
    .refine((val) => {
      const isEmail = EMAIL_REGEX.test(val);
      const isPhone = /^\+?\d+$/.test(val); // Accepts any numeric string with optional + for flexibility
      return isEmail || isPhone;
    }, t('auth.validation.emailOrPhone')),
  password: z
    .string({ message: t('auth.validation.passwordRequired') })
    .min(6, t('auth.validation.passwordMin6')),
});

export type LoginFormValues = z.infer<typeof loginSchema>;

// Signup Schema
export const signupSchema = z
  .object({
    name: z
      .string({ message: t('auth.validation.nameRequired') })
      .trim()
      .min(1, t('auth.validation.nameRequired'))
      .min(2, t('auth.validation.nameMin2'))
      .max(32, t('auth.validation.nameMax32'))
      .regex(NAME_REGEX, NAME_REGEX_MESSAGE),
    identifier: z
      .string({ message: t('auth.validation.required') })
      .min(1, t('auth.validation.required'))
      .refine(
        (val) => isEmailIdentifier(val) || isPhoneIdentifier(val),
        t('auth.validation.emailOrKuwaitiPhone'),
      ),
    password: z
      .string({ message: t('auth.validation.passwordRequired') })
      .min(8, t('auth.validation.passwordMin8')),
    confirmPassword: z
      .string({ message: t('auth.validation.confirmRequired') })
      .min(1, t('auth.validation.confirmRequired')),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: t('auth.validation.passwordsMismatch'),
    path: ['confirmPassword'],
  });

export type SignupFormValues = z.infer<typeof signupSchema>;
