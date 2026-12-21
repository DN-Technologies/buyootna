import { z } from 'zod';

import { t } from '@/shared/i18n';

export const changePasswordSchema = z
  .object({
    oldPassword: z.string().min(1, t('more.password.currentRequired')),
    newPassword: z
      .string()
      .min(6, t('more.password.newMin6')),
    confirmPassword: z.string().min(1, t('auth.validation.confirmRequired')),
    logoutAllDevices: z.boolean(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: t('more.password.mismatch'),
    path: ['confirmPassword'],
  })
  .refine((data) => data.newPassword !== data.oldPassword, {
    message: t('more.password.mustDiffer'),
    path: ['newPassword'],
  });

export type ChangePasswordFormValues = z.infer<typeof changePasswordSchema>;
