import {
  BadRequestException,
  Injectable,
  NotFoundException,
} from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { IdentityType, Prisma, Role } from '@prisma/client';
import { PrismaService } from '../../../../core/prisma/prisma.service';
import { assertNameNotReserved } from '../../../../core/content-filter/reserved-names';
import {
  checkUserExists,
  defaultLoginMethod,
} from '../../../../core/utils/user.utils';
import {
  AdminUpdateStatusDto,
  UserAccountStatusAction,
} from '../../dto/admin-update-status.dto';
import { AdminCreateIndividualDto } from '../../dto/admin-create-individual.dto';
import { AdminAuditLogService } from '../audit/admin-audit-log.service';

import { StorageService } from '../../../../core/storage/storage.service';
import { withProviderIdImagesDeleted } from '../../../providers/provider-id-images';
/** The account itself: delete it, change its status, add an individual. */
@Injectable()
export class AdminUserAccountService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly auditLog: AdminAuditLogService,
    private readonly storage: StorageService,
  ) {}

  async deleteUser(id: string, adminUserId?: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }
    if (user.isAdmin) {
      throw new BadRequestException('لا يمكن حذف حساب المشرف');
    }
    // The entry and the delete commit together: no delete without a record.
    // The audit log keeps plain ids, so the entry outlives the account.
    // A provider's civil ID images are deleted from storage after it
    await withProviderIdImagesDeleted(
      this.prisma,
      this.storage,
      { identity: { userId: id } },
      () => this.deleteAudited(id, user.createdAt, adminUserId),
    );
    return { message: 'تم حذف المستخدم بنجاح' };
  }

  private deleteAudited(id: string, createdAt: Date, adminUserId?: string) {
    return this.prisma.$transaction(async (tx) => {
      await tx.user.delete({ where: { id } });
      await this.auditLog.record(
        {
          actorAdminId: adminUserId,
          action: 'USER_DELETED',
          targetType: 'USER',
          targetId: id,
          targetUserId: id,
          // No name, email or phone: the log is kept for years and can't
          // be edited, and the account was deleted
          metadata: { accountCreatedAt: createdAt.toISOString() },
        },
        tx,
      );
    });
  }

  async updateUserStatus(
    id: string,
    dto: AdminUpdateStatusDto,
    adminUserId?: string,
  ) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('المستخدم غير موجود');
    }

    if (user.isAdmin) {
      throw new BadRequestException('لا يمكن تعديل أو تعطيل حساب المشرف');
    }

    const dataToUpdate: Prisma.UserUpdateInput = {};

    // Suspend and block are the admin's decision: suspendedAt/Until are
    // cleared so signing in (or the timed-reactivation job) can't undo them
    const signOut = dto.status !== UserAccountStatusAction.ACTIVE;
    switch (dto.status) {
      case UserAccountStatusAction.BLOCKED:
        dataToUpdate.isBlocked = true;
        dataToUpdate.suspendedAt = null;
        dataToUpdate.suspendedUntil = null;
        break;
      case UserAccountStatusAction.SUSPENDED:
        dataToUpdate.isDisabled = true;
        dataToUpdate.suspendedAt = null;
        dataToUpdate.suspendedUntil = null;
        break;
      case UserAccountStatusAction.ACTIVE:
        dataToUpdate.isDisabled = false;
        dataToUpdate.isBlocked = false;
        dataToUpdate.suspendedAt = null;
        dataToUpdate.suspendedUntil = null;
        break;
    }

    // Ending every session signs the user out on all devices at once
    const updatedUser = await this.prisma.$transaction(async (tx) => {
      const updated = await tx.user.update({
        where: { id },
        data: dataToUpdate,
      });
      if (signOut) {
        await tx.session.deleteMany({ where: { userId: id } });
      }
      await this.auditLog.record(
        {
          actorAdminId: adminUserId,
          action: 'USER_STATUS_CHANGED',
          targetType: 'USER',
          targetId: id,
          targetUserId: id,
          metadata: { status: dto.status },
        },
        tx,
      );
      return updated;
    });

    const userWithoutPassword = { ...updatedUser };
    delete (userWithoutPassword as Partial<typeof userWithoutPassword>)
      .password;

    return {
      message: 'تم تحديث حالة المستخدم بنجاح',
      user: userWithoutPassword,
    };
  }

  async createIndividual(dto: AdminCreateIndividualDto) {
    if (!dto.email && !dto.phone) {
      throw new BadRequestException(
        'يجب توفير البريد الإلكتروني أو رقم الهاتف على الأقل',
      );
    }

    const email = dto.email ? dto.email.trim().toLowerCase() : undefined;
    const phone = dto.phone ? dto.phone.trim() : undefined;

    await checkUserExists(this.prisma, email, phone);

    // «بيوتنا»'s own names are reserved, for admins too
    assertNameNotReserved(dto.name);

    // Password generation or hashing
    const plainPassword =
      dto.password || Math.random().toString(36).slice(-8) + 'Aa1!';
    const hashedPassword = await bcrypt.hash(plainPassword, 10);

    // Resolve plan if provided
    let activePlanId: string | undefined;
    if (dto.planId) {
      const plan = await this.prisma.plan.findFirst({
        where: {
          OR: [{ id: dto.planId }, { slug: dto.planId }, { name: dto.planId }],
        },
      });
      if (plan) {
        activePlanId = plan.id;
      }
    }

    const result = await this.prisma.$transaction(
      async (tx) => {
        const derivedName =
          dto.name?.trim() ||
          (email ? email.split('@')[0] : phone) ||
          'مستخدم جديد';

        const user = await tx.user.create({
          data: {
            email,
            phone,
            // An admin-entered number counts as verified
            phoneVerifiedAt: phone ? new Date() : undefined,
            loginMethod: defaultLoginMethod(email, phone),
            password: hashedPassword,
            role: Role.INDIVIDUAL,
            name: derivedName,
            activePlanId,
          },
        });

        const profile = await tx.individualProfile.create({
          data: { userId: user.id },
        });

        const identity = await tx.identity.create({
          data: {
            userId: user.id,
            type: IdentityType.INDIVIDUAL,
            isActive: true,
            individualData: {
              create: {
                name: derivedName,
              },
            },
          },
        });

        return { user, profile, identity };
      },
      { timeout: 15000 },
    );

    const userWithoutPassword = { ...result.user };
    delete (userWithoutPassword as Partial<typeof userWithoutPassword>)
      .password;

    return {
      message: 'تم إضافة الفرد بنجاح',
      user: userWithoutPassword,
      profile: result.profile,
      identity: result.identity,
    };
  }
}
