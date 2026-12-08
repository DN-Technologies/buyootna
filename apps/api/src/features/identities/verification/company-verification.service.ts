import {
  BadRequestException,
  ConflictException,
  Injectable,
} from '@nestjs/common';
import { Prisma, VerificationKind, VerificationStatus } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { StorageService } from 'src/core/storage/storage.service';
import { FeatureFlagsService } from '../../feature-flags/feature-flags.service';
import {
  assertLicenseAvailable,
  normalizeLicenseNumber,
} from '../persona-rules';
import { SubmitVerificationDto } from './company-verification.dto';
import { isRenewalDue, licenseExpiryDate } from './license-expiry';
import { VerificationRenewalService } from './verification-renewal.service';
import { VerificationRepository } from './verification-repository';
import {
  cleanIssues,
  fileMeta,
  isOpen,
  LICENSE_FOLDER,
  LICENSE_RENEWAL_FLAG,
  toVerificationView,
  VerificationIssues,
} from './verification.types';

/**
 * «طلب التوثيق», the company's (or office's) side: it sends its licence
 * (number, activity, expiry and image) for the «موثق» badge, and when the
 * admin sends fields back it fixes only those and sends it again. The
 * admin's side is VerificationReviewService; «تحديث البيانات» is
 * VerificationRenewalService.
 */
@Injectable()
export class CompanyVerificationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
    private readonly repo: VerificationRepository,
    private readonly renewal: VerificationRenewalService,
    private readonly flags: FeatureFlagsService,
  ) {}

  /**
   * النشاط on a request: the company's registered specialty («التخصص» at
   * sign-up), never another one (QA: a company registered for one could be
   * verified under another). Only a company without one (older accounts)
   * names it.
   */
  private activityOf(
    provider: { specialty: string | null },
    sent: string | undefined,
  ): string | null {
    return provider.specialty?.trim() || sent?.trim() || null;
  }

  /**
   * The badge, the verified licence and the latest request (null: never
   * sent one). `renewalDue`: verified, the licence expires within 30 days
   * and no request is open -- «تحديث البيانات» shows (with the
   * license-renewal flag on for the user).
   */
  async getMine(userId: string, identityId: string) {
    const provider = await this.repo.providerOf(userId, identityId);
    const request = await this.repo.latest(identityId);
    const open = !!request && isOpen(request.status);
    return {
      isVerified: provider.isVerified,
      renewalDue:
        provider.isVerified &&
        !open &&
        isRenewalDue(provider.licenseExpiresAt) &&
        (await this.flags.isEnabled(LICENSE_RENEWAL_FLAG, userId)),
      license: provider.isVerified
        ? {
            licenseNumber: provider.licenseNumber,
            licenseActivity: provider.licenseActivity,
            licenseExpiry: provider.licenseExpiry,
            licenseExpiresAt: provider.licenseExpiresAt,
          }
        : null,
      request: request ? toVerificationView(request) : null,
    };
  }

  async submit(
    userId: string,
    identityId: string,
    dto: SubmitVerificationDto,
    file?: Express.Multer.File,
  ) {
    const provider = await this.repo.providerOf(userId, identityId);
    const open = await this.repo.openRequest(identityId);
    if (open) {
      throw new ConflictException(
        open.status === VerificationStatus.PENDING
          ? 'طلبك قيد المراجعة'
          : 'أكمل البيانات المطلوبة في طلبك الحالي',
      );
    }
    if (dto.kind === VerificationKind.RENEWAL) {
      if (!(await this.flags.isEnabled(LICENSE_RENEWAL_FLAG, userId))) {
        throw new BadRequestException('تجديد الرخصة غير متاح حالياً');
      }
      return this.renewal.submit(identityId, provider, dto, file);
    }
    if (provider.isVerified) {
      throw new BadRequestException('حسابك موثق بالفعل');
    }
    const licenseNumber = normalizeLicenseNumber(dto.licenseNumber ?? '');
    if (!licenseNumber) throw new BadRequestException('رقم الرخصة مطلوب');
    if (!file) throw new BadRequestException('صورة الرخصة مطلوبة');
    await assertLicenseAvailable(this.prisma, licenseNumber, identityId);

    const licenseFileUrl = await this.storageService.uploadFile(
      file,
      LICENSE_FOLDER,
    );
    try {
      const created = await this.prisma.companyVerificationRequest.create({
        data: {
          identityId,
          licenseNumber,
          licenseActivity: this.activityOf(provider, dto.licenseActivity),
          licenseExpiry: dto.licenseExpiry?.trim() || null,
          licenseExpiresAt: licenseExpiryDate(
            dto.licenseExpiryDate,
            dto.licenseExpiry,
          ),
          licenseFileUrl,
          ...fileMeta(file),
        },
      });
      return toVerificationView(created);
    } catch (error) {
      await this.storageService.deleteFile(licenseFileUrl);
      throw error;
    }
  }

  /** «اعادة ارسال الطلب»: only the fields the admin sent back change. */
  async resubmit(
    userId: string,
    identityId: string,
    dto: SubmitVerificationDto,
    file?: Express.Multer.File,
  ) {
    const provider = await this.repo.providerOf(userId, identityId);
    const request = await this.repo.openRequest(
      identityId,
      VerificationStatus.CHANGES_REQUESTED,
    );
    if (!request) {
      throw new BadRequestException('لا يوجد طلب بحاجة إلى استكمال');
    }
    const issues = cleanIssues(request.issues as VerificationIssues | null);
    const data: Prisma.CompanyVerificationRequestUpdateInput = {};

    if (issues.licenseNumber) {
      const licenseNumber = normalizeLicenseNumber(dto.licenseNumber ?? '');
      if (!licenseNumber) throw new BadRequestException('رقم الرخصة مطلوب');
      await assertLicenseAvailable(this.prisma, licenseNumber, identityId);
      data.licenseNumber = licenseNumber;
    }
    if (issues.licenseActivity) {
      const activity = this.activityOf(provider, dto.licenseActivity);
      if (!activity) throw new BadRequestException('النشاط مطلوب');
      data.licenseActivity = activity;
    }
    if (issues.licenseExpiry) {
      const expiry = dto.licenseExpiry?.trim();
      if (!expiry) throw new BadRequestException('تاريخ الانتهاء مطلوب');
      data.licenseExpiry = expiry;
      data.licenseExpiresAt = licenseExpiryDate(dto.licenseExpiryDate, expiry);
    }
    if (issues.licenseFile && !file) {
      throw new BadRequestException('صورة الرخصة مطلوبة');
    }
    const newFileUrl =
      issues.licenseFile && file
        ? await this.storageService.uploadFile(file, LICENSE_FOLDER)
        : undefined;
    if (newFileUrl && file) {
      data.licenseFileUrl = newFileUrl;
      Object.assign(data, fileMeta(file));
    }

    try {
      const updated = await this.prisma.companyVerificationRequest.update({
        where: { id: request.id },
        data: {
          ...data,
          status: VerificationStatus.PENDING,
          issues: Prisma.DbNull,
          submittedAt: new Date(),
        },
      });
      // A renewal without a new image points at the verified licence's
      // file: that one stays
      if (newFileUrl && request.licenseFileUrl !== provider.licenseFileUrl) {
        await this.storageService.deleteFile(request.licenseFileUrl);
      }
      return toVerificationView(updated);
    } catch (error) {
      await this.storageService.deleteFile(newFileUrl);
      throw error;
    }
  }
}
