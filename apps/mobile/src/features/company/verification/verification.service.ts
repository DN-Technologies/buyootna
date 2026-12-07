import apiClient from '@/shared/api/api';

export type VerificationStatus = 'PENDING' | 'CHANGES_REQUESTED' | 'APPROVED';

// NEW: the first «طلب توثيق». RENEWAL: «تحديث البيانات» of a verified account
export type VerificationKind = 'NEW' | 'RENEWAL';

/** The fields the admin can send back, each with a reason. */
export type VerificationField =
  | 'licenseFile'
  | 'licenseNumber'
  | 'licenseActivity'
  | 'licenseExpiry';

export type VerificationIssues = Partial<
  Record<VerificationField | 'note', string>
>;

export interface VerificationRequest {
  id: string;
  status: VerificationStatus;
  kind: VerificationKind;
  licenseActivity: string | null;
  licenseNumber: string;
  licenseExpiry: string | null;
  licenseFileUrl: string;
  licenseFileName: string | null;
  licenseFileSize: number | null;
  licenseFileType: string | null;
  issues: VerificationIssues | null;
  submittedAt: string;
  reviewedAt: string | null;
  createdAt: string;
}

/** The verified licence on the account (null when not verified). */
export interface VerifiedLicense {
  licenseNumber: string | null;
  licenseActivity: string | null;
  licenseExpiry: string | null;
  licenseExpiresAt: string | null;
}

export interface MyVerification {
  isVerified: boolean;
  // The licence expires within 30 days and nothing is open: «تحديث البيانات»
  renewalDue: boolean;
  license: VerifiedLicense | null;
  request: VerificationRequest | null;
}

/** A picked licence image or PDF. */
export interface LicenseFile {
  uri: string;
  name?: string | null;
  mimeType?: string | null;
}

export interface VerificationForm {
  licenseNumber?: string;
  licenseActivity?: string;
  licenseExpiry?: string;
  // The picked expiry, sent with its text so the server needn't read it
  licenseExpiryDate?: Date | null;
  // RENEWAL: number and activity stay; only expiry (and maybe the image)
  kind?: VerificationKind;
  file?: LicenseFile | null;
}

/** "2027-04-15": the picked day, as the device shows it. */
export const isoDay = (date: Date) =>
  `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`;

const toFormData = (form: VerificationForm) => {
  const data = new FormData();
  if (form.licenseNumber) data.append('licenseNumber', form.licenseNumber);
  if (form.licenseActivity) data.append('licenseActivity', form.licenseActivity);
  if (form.licenseExpiry) data.append('licenseExpiry', form.licenseExpiry);
  if (form.licenseExpiryDate) {
    data.append('licenseExpiryDate', isoDay(form.licenseExpiryDate));
  }
  if (form.kind) data.append('kind', form.kind);
  if (form.file) {
    data.append('license', {
      uri: form.file.uri,
      name: form.file.name || 'license.jpg',
      type: form.file.mimeType || 'image/jpeg',
    } as unknown as Blob);
  }
  return data;
};

const MULTIPART = { headers: { 'Content-Type': 'multipart/form-data' } };

/** «طلب التوثيق» of the current company. */
export const verificationService = {
  async get(identityId: string): Promise<MyVerification> {
    const res = await apiClient.get(`/identities/${identityId}/verification`);
    return res.data;
  },

  async submit(
    identityId: string,
    form: VerificationForm,
  ): Promise<VerificationRequest> {
    const res = await apiClient.post(
      `/identities/${identityId}/verification`,
      toFormData(form),
      MULTIPART,
    );
    return res.data;
  },

  /** «اعادة ارسال الطلب»: only the fields the admin sent back are read. */
  async resubmit(
    identityId: string,
    form: VerificationForm,
  ): Promise<VerificationRequest> {
    const res = await apiClient.patch(
      `/identities/${identityId}/verification`,
      toFormData(form),
      MULTIPART,
    );
    return res.data;
  },
};
