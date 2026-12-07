import { BadRequestException, Injectable } from '@nestjs/common';
import { VerificationKind } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { StorageService } from 'src/core/storage/storage.service';
import { SubmitVerificationDto } from './company-verification.dto';
import { isRenewalDue, licenseExpiryDate } from './license-expiry';
import { VerificationProvider } from './verification-repository';
import {
  fileMeta,
  LICENSE_FOLDER,
  toVerificationView,
} from './verification.types';

/**
 * «تحديث البيانات»: a verified account whose licence expires within 30 days
 * sends the renewed one. النشاط and the number stay as verified; the new
 * expiry is required, a new image optional (else the current one carries
 * over). The badge stays while it is reviewed.
 */
@Injectable()
export class VerificationRenewalService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  /** The caller has checked that no request is open. */
  async submit(
    identityId: string,
    provider: VerificationProvider,
    dto: SubmitVerificationDto,
    file?: Express.Multer.File,
  ) {
    if (!provider.isVerified || !provider.licenseNumber) {
      throw new BadRequestException('تجديد الرخصة متاح للحسابات الموثقة فقط');
    }
    if (!isRenewalDue(provider.licenseExpiresAt)) {
      throw new BadRequestException(
        'يمكن تجديد الرخصة خلال 30 يوما من تاريخ انتهائها',
      );
    }
    const expiry = dto.licenseExpiry?.trim();
    if (!expiry) throw new BadRequestException('تاريخ الانتهاء مطلوب');
    const currentFile = provider.licenseFileUrl;
    if (!file && !currentFile) {
      throw new BadRequestException('صورة الرخصة مطلوبة');
    }

    const uploaded = file
      ? await this.storageService.uploadFile(file, LICENSE_FOLDER)
      : undefined;
    try {
      const created = await this.prisma.companyVerificationRequest.create({
        data: {
          identityId,
          kind: VerificationKind.RENEWAL,
          licenseNumber: provider.licenseNumber,
          licenseActivity: provider.licenseActivity,
          licenseExpiry: expiry,
          licenseExpiresAt: licenseExpiryDate(dto.licenseExpiryDate, expiry),
          licenseFileUrl: (uploaded ?? currentFile) as string,
          ...(file ? fileMeta(file) : {}),
        },
      });
      return toVerificationView(created);
    } catch (error) {
      await this.storageService.deleteFile(uploaded);
      throw error;
    }
  }
}
