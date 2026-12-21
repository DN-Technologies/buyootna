import { z } from 'zod';

import { t } from '@/shared/i18n';
import {
  BUSINESS_NAME_MESSAGE,
  BUSINESS_NAME_PATTERN,
} from '@/shared/utils/businessName';
import { ABOUT_MAX_LENGTH } from '@/shared/utils/location';

import { isEmailIdentifier, isPhoneIdentifier } from './authSchemas';

export const companyLoginSchema = z.object({
  identifier: z
    .string({ message: t('auth.validation.required') })
    .min(1, t('auth.validation.required'))
    .refine((val) => {
      const isEmail = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(val);
      const isPhone = /^\+?\d+$/.test(val);
      return isEmail || isPhone;
    }, t('auth.validation.emailOrPhone')),
  password: z
    .string({ message: t('auth.validation.passwordRequired') })
    .min(6, t('auth.validation.passwordMin6')),
});

export type CompanyLoginFormValues = z.infer<typeof companyLoginSchema>;

// `includeAccountFields` controls whether email/phone/password are required.
// They're only needed when this form is creating a brand-new user account
// (logged-out signup). When adding an extra identity to an already logged-in
// account, that account already has these fields, so they're skipped.
export function createCompanySignupSchema(includeAccountFields: boolean) {
  const base = z.object({
    type: z.enum(['company', 'office']),
    // Step 1: Basic Info
    name: z
      .string({ message: t('auth.validation.nameRequired') })
      .trim()
      .min(2, t('auth.validation.nameTooShort'))
      .regex(BUSINESS_NAME_PATTERN, BUSINESS_NAME_MESSAGE),
    // One «البريد الإلكتروني أو رقم الهاتف», as an individual's sign-up (QA:
    // two fields). An email gets the code by email, a phone by SMS
    identifier: includeAccountFields
      ? z
          .string({ message: t('auth.validation.required') })
          .trim()
          .min(1, t('auth.validation.required'))
          .refine(
            (val) => isEmailIdentifier(val) || isPhoneIdentifier(val),
            t('auth.validation.emailOrKuwaitiPhone'),
          )
      : z.string().optional(),
    password: includeAccountFields
      ? z
          .string({ message: t('auth.validation.passwordRequired') })
          .min(8, t('auth.validation.passwordMin8'))
      : z.string().optional(),
    confirmPassword: includeAccountFields
      ? z.string({ message: t('auth.validation.confirmRequired') })
      : z.string().optional(),

    // Step 2: Details
    services: z.string().optional(),
    hqLocation: z.string().optional(),
    serviceAreas: z.string().optional(),
    about: z.string().max(ABOUT_MAX_LENGTH).optional(),
    logo: z.any().optional(),

    // Step 3. A company: «التخصص» (its licence comes with «طلب التوثيق»).
    // An office: its licence, as before
    specialty: z.string().optional(),
    licenseActivity: z.string().optional(),
    licenseNumber: z.string().optional(),
    licenseExpiry: z.string().optional(),
    licenseFile: z.any().optional(),
  });

  const byType = base.superRefine((data, ctx) => {
    if (data.type === 'company' && !data.specialty?.trim()) {
      ctx.addIssue({
        code: 'custom',
        message: t('auth.validation.specialtyRequired'),
        path: ['specialty'],
      });
    }
    // Figma (company sign-up and adding a company): «المقر الرئيسي» is
    // required; «مناطق تقديم الخدمة» too on sign-up
    if (data.type === 'company' && !data.hqLocation?.trim()) {
      ctx.addIssue({ code: 'custom', message: t('auth.validation.headquartersRequired'), path: ['hqLocation'] });
    }
    if (data.type === 'company' && includeAccountFields && !data.serviceAreas?.trim()) {
      ctx.addIssue({
        code: 'custom',
        message: t('auth.validation.serviceAreasRequired'),
        path: ['serviceAreas'],
      });
    }
  });

  return includeAccountFields
    ? byType.refine((data) => data.password === data.confirmPassword, {
        message: t('auth.validation.passwordsMismatch'),
        path: ['confirmPassword'],
      })
    : byType;
}

export const companySignupSchema = createCompanySignupSchema(true);

export type CompanySignupFormValues = z.infer<typeof companySignupSchema>;

// Helpers to validate specific steps
export function getStep1Fields(
  includeAccountFields: boolean,
): (keyof CompanySignupFormValues)[] {
  return includeAccountFields
    ? ['name', 'identifier', 'password', 'confirmPassword']
    : ['name'];
}
export const STEP_2_FIELDS: (keyof CompanySignupFormValues)[] = [
  'services',
  'hqLocation',
  'about',
  'logo',
];
