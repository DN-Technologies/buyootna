import { BadRequestException, Injectable } from '@nestjs/common';
import { Prisma, VerificationKind, VerificationStatus } from '@prisma/client';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { assertLicenseAvailable } from '../persona-rules';
import { VerificationRepository } from './verification-repository';
import {
  cleanIssues,
  VERIFICATION_FIELDS,
  VerificationIssues,
} from './verification.types';

/**
 * The admin's side of «طلب التوثيق»: approve the pending request (its
 * licence goes onto the company/office and the badge is on) or send chosen
 * fields back with a reason each.
 */
@Injectable()
export class VerificationReviewService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly repo: VerificationRepository,
  ) {}

  /** The open request awaiting the admin, if any. */
  pendingFor(identityId: string) {
    return this.repo.openRequest(identityId, VerificationStatus.PENDING);
  }

  /**
   * Approves the pending request: its licence goes onto the company or
   * office and the badge is on. Null when there's no pending request.
   */
  async approve(identityId: string, adminUserId?: string) {
    const request = await this.pendingFor(identityId);
    if (!request) return null;
    return this.prisma.$transaction(async (tx) => {
      await assertLicenseAvailable(tx, request.licenseNumber, identityId);
      // A renewal's new expiry restarts the 30-day reminder
      await this.repo.updateProvider(
        identityId,
        {
          licenseNumber: request.licenseNumber,
          licenseActivity: request.licenseActivity,
          licenseExpiry: request.licenseExpiry,
          licenseExpiresAt: request.licenseExpiresAt,
          licenseRenewalNotifiedAt: null,
          licenseFileUrl: request.licenseFileUrl,
          isVerified: true,
        },
        tx,
      );
      return tx.companyVerificationRequest.update({
        where: { id: request.id },
        data: {
          status: VerificationStatus.APPROVED,
          issues: Prisma.DbNull,
          reviewedAt: new Date(),
          reviewedById: adminUserId ?? null,
        },
      });
    });
  }

  /**
   * Sends the open request back with a reason per field (and/or a general
   * note). Null when there is no open request.
   */
  async requestChanges(
    identityId: string,
    rawIssues: VerificationIssues,
    adminUserId?: string,
  ) {
    const request = await this.repo.openRequest(identityId);
    if (!request) return null;
    const issues = cleanIssues(rawIssues);
    if (!Object.keys(issues).length) {
      throw new BadRequestException('حدد البيانات المطلوب تعديلها');
    }
    // Only a general note: the whole licence is asked again
    const onlyNote = VERIFICATION_FIELDS.every((field) => !issues[field]);
    if (onlyNote) {
      for (const field of VERIFICATION_FIELDS) issues[field] = issues.note;
    }
    // A first request: the badge is off until it is fixed. A renewal keeps
    // it (owner: the badge stays during renewal)
    if (request.kind !== VerificationKind.RENEWAL) {
      await this.repo.updateProvider(identityId, { isVerified: false });
    }
    return this.prisma.companyVerificationRequest.update({
      where: { id: request.id },
      data: {
        status: VerificationStatus.CHANGES_REQUESTED,
        issues,
        reviewedAt: new Date(),
        reviewedById: adminUserId ?? null,
      },
    });
  }
}
