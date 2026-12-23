import {
  BadRequestException,
  ConflictException,
  ForbiddenException,
  Injectable,
  NotFoundException,
  ServiceUnavailableException,
} from '@nestjs/common';
import {
  IdentityType,
  Prisma,
  ProviderIdentityCheck,
  ProviderStatus,
} from '@prisma/client';

import { parseWorkingHours } from '../../common/utils/working-hours.util';
import { assertCleanContent } from '../../core/content-filter/content-filter';
import { assertNameNotReserved } from '../../core/content-filter/reserved-names';
import { PrismaService } from '../../core/prisma/prisma.service';
import { StorageService } from '../../core/storage/storage.service';
import type { RequestUser } from '../auth/strategies/jwt.strategy';
import { TERMS_VERSION } from '../auth/dto/terms-acceptance.dto';
import {
  assertNoPersonaOfType,
  lockKeys,
  normalizeLicenseNumber,
} from '../identities/persona-rules';
import { STORY_IMAGE_TYPES } from '../stories/stories.constants';
import { probeImage } from '../stories/utils/image-probe';
import {
  CreateProviderDto,
  PORTFOLIO_MAX,
  ProviderIdentityCheckDto,
  UpdateProviderDto,
} from './providers.dto';
import { providerBadge } from './provider-badge';
import { isTradeId, PROVIDER_TRADES, serviceIdsOf } from './trades';

/** The ID images' prefix is readable by anyone: they aren't kept or shown. */
export const PRIVATE_STORAGE_MISSING =
  'تعذر حفظ صور الهوية بشكل آمن الآن، حاول لاحقاً';

/** A photo for the profile, the portfolio or the ID check. */
export const PROVIDER_IMAGE_MAX_BYTES = 8 * 1024 * 1024;

export type IdentityCheckFiles = {
  front?: Express.Multer.File[];
  back?: Express.Multer.File[];
  selfie?: Express.Multer.File[];
};

/** Once sent, these must match the civil ID: only a review reopens them. */
const LOCKED_AFTER_SENDING = ['name', 'dateOfBirth'] as const;
const EDITABLE: ProviderStatus[] = ['DRAFT', 'CHANGES_REQUESTED'];
// A civil ID number may be used by one provider only
const HOLDS_CIVIL_ID: ProviderStatus[] = ['PENDING', 'APPROVED'];

@Injectable()
export class ProvidersService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storage: StorageService,
  ) {}

  trades() {
    return PROVIDER_TRADES;
  }

  /**
   * «مقدم خدمة فردي» added to the caller's account (after the phone sign-up
   * or from an existing account). Starts as a DRAFT: not listed, nothing
   * reviewed until it is sent. The app then switches to it.
   */
  async create(user: RequestUser, dto: CreateProviderDto) {
    this.assertTrades(dto.mainTrade, dto.trades, dto.services);
    assertCleanContent(dto.name, dto.bio);
    assertNameNotReserved(dto.name);
    const workingHours = this.workingHoursOf(dto.workingHours);

    const identity = await this.prisma.$transaction(async (tx) => {
      await lockKeys(tx, `persona:${user.userId}:PROVIDER`);
      await assertNoPersonaOfType(tx, user.userId, IdentityType.PROVIDER);
      return tx.identity.create({
        data: {
          userId: user.userId,
          type: IdentityType.PROVIDER,
          isActive: false,
          termsAcceptedAt: new Date(),
          termsVersion: TERMS_VERSION,
          providerData: {
            create: {
              name: dto.name.trim(),
              dateOfBirth: dto.dateOfBirth ? new Date(dto.dateOfBirth) : null,
              mainTrade: dto.mainTrade,
              trades: this.extraTrades(dto.mainTrade, dto.trades),
              services: dto.services ?? [],
              serviceAreas: dto.serviceAreas ?? [],
              experienceYears: dto.experienceYears ?? null,
              bio: dto.bio?.trim() || null,
              ...(workingHours !== undefined && { workingHours }),
              acceptingRequests: dto.acceptingRequests ?? true,
            },
          },
        },
        select: { id: true },
      });
    });
    return this.mine(identity.id);
  }

  /** The provider's own profile and where its application stands. */
  async mine(identityId: string) {
    const data = await this.prisma.providerIdentityData.findUnique({
      where: { identityId },
    });
    if (!data) throw new NotFoundException('ملف مزود الخدمة غير موجود');
    const check = await this.latestCheck(identityId);
    return {
      ...data,
      // «موثّق»: approved and the civil ID still valid (EXPIRED once it ends)
      badge: providerBadge(data.status, check),
      identityCheck: check
        ? {
            id: check.id,
            status: check.status,
            issues: check.issues,
            submittedAt: check.submittedAt,
            reviewedAt: check.reviewedAt,
            civilIdExpiry: check.civilIdExpiry,
            // The photos are never sent back, only whether they are there
            hasImages: !!(check.frontKey && check.backKey && check.selfieKey),
          }
        : null,
    };
  }

  async update(user: RequestUser, dto: UpdateProviderDto) {
    const current = await this.ownData(user);
    if (current.status === 'REJECTED') {
      throw new ForbiddenException('لا يمكن تعديل طلب مرفوض');
    }
    if (!EDITABLE.includes(current.status)) {
      const locked = LOCKED_AFTER_SENDING.filter((f) => dto[f] !== undefined);
      if (locked.length) {
        throw new BadRequestException(
          'لا يمكن تعديل الاسم أو تاريخ الميلاد بعد إرسال الطلب',
        );
      }
    }
    const mainTrade = dto.mainTrade ?? current.mainTrade;
    const trades = dto.trades ?? current.trades;
    const services = dto.services ?? current.services;
    if (dto.mainTrade || dto.trades || dto.services) {
      this.assertTrades(mainTrade, trades, services);
    }
    assertCleanContent(dto.name, dto.bio);
    // A new name may not be «بيوتنا»'s; the one on file may be kept
    assertNameNotReserved(dto.name, current.name);
    const workingHours = this.workingHoursOf(dto.workingHours);

    await this.prisma.providerIdentityData.update({
      where: { identityId: user.identityId },
      data: {
        ...(dto.name !== undefined && { name: dto.name.trim() }),
        ...(dto.dateOfBirth !== undefined && {
          dateOfBirth: new Date(dto.dateOfBirth),
        }),
        ...(dto.mainTrade !== undefined && { mainTrade }),
        ...((dto.trades !== undefined || dto.mainTrade !== undefined) && {
          trades: this.extraTrades(mainTrade, trades),
        }),
        ...(dto.services !== undefined && { services }),
        ...(dto.serviceAreas !== undefined && {
          serviceAreas: dto.serviceAreas,
        }),
        ...(dto.experienceYears !== undefined && {
          experienceYears: dto.experienceYears,
        }),
        ...(dto.bio !== undefined && { bio: dto.bio.trim() || null }),
        ...(workingHours !== undefined && { workingHours }),
        ...(dto.acceptingRequests !== undefined && {
          acceptingRequests: dto.acceptingRequests,
        }),
      },
    });
    return this.mine(user.identityId);
  }

  /** «إضافة صورة شخصية»: public, shown on the card. */
  async setAvatar(user: RequestUser, file?: Express.Multer.File) {
    const current = await this.ownData(user);
    this.assertImage(file, 'الصورة الشخصية');
    const url = await this.storage.uploadFile(file!, 'providers/avatars');
    await this.prisma.providerIdentityData.update({
      where: { identityId: user.identityId },
      data: { avatarUrl: url },
    });
    await this.storage.deleteFile(current.avatarUrl);
    return this.mine(user.identityId);
  }

  /** «معرض الأعمال»: adds photos, up to 10 in all. */
  async addPortfolio(user: RequestUser, files: Express.Multer.File[] = []) {
    const current = await this.ownData(user);
    if (!files.length)
      throw new BadRequestException('أضف صورة واحدة على الأقل');
    if (current.portfolio.length + files.length > PORTFOLIO_MAX) {
      throw new BadRequestException(
        `يمكن إضافة ${PORTFOLIO_MAX} صور كحد أقصى في معرض الأعمال`,
      );
    }
    files.forEach((f) => this.assertImage(f, 'صورة العمل'));
    const urls: string[] = [];
    try {
      for (const f of files) {
        urls.push(await this.storage.uploadFile(f, 'providers/portfolio'));
      }
    } catch (error) {
      await Promise.all(urls.map((u) => this.storage.deleteFile(u)));
      throw error;
    }
    await this.prisma.providerIdentityData.update({
      where: { identityId: user.identityId },
      data: { portfolio: [...current.portfolio, ...urls] },
    });
    return this.mine(user.identityId);
  }

  async removePortfolio(user: RequestUser, url: string) {
    const current = await this.ownData(user);
    if (!current.portfolio.includes(url)) {
      throw new NotFoundException('الصورة غير موجودة');
    }
    await this.prisma.providerIdentityData.update({
      where: { identityId: user.identityId },
      data: { portfolio: current.portfolio.filter((u) => u !== url) },
    });
    await this.storage.deleteFile(url);
    return this.mine(user.identityId);
  }

  /**
   * «تحقق الهوية والتوثيق»: the civil ID's two sides and a selfie, kept in
   * private storage. Replaces an earlier check that wasn't sent yet. It is
   * reviewed once the whole application is sent (submit).
   */
  async saveIdentityCheck(
    user: RequestUser,
    dto: ProviderIdentityCheckDto,
    files: IdentityCheckFiles = {},
  ) {
    const current = await this.ownData(user);
    if (!EDITABLE.includes(current.status)) {
      throw new BadRequestException('طلبك قيد المراجعة أو تمت مراجعته');
    }
    if (dto.declaration !== true) {
      throw new BadRequestException(
        'يجب الإقرار بأن إقامتك سارية وأنه يحق لك مزاولة هذا العمل',
      );
    }
    const civilIdNumber = normalizeLicenseNumber(dto.civilIdNumber);
    if (!/^\d{12}$/.test(civilIdNumber)) {
      throw new BadRequestException('الرقم المدني يتكون من 12 رقماً');
    }
    if (dto.civilIdExpiry && new Date(dto.civilIdExpiry) <= new Date()) {
      throw new BadRequestException('البطاقة المدنية منتهية الصلاحية');
    }
    const front = files.front?.[0];
    const back = files.back?.[0];
    const selfie = files.selfie?.[0];
    const front_ = this.assertImage(front, 'صورة البطاقة (الوجه)');
    const back_ = this.assertImage(back, 'صورة البطاقة (الخلف)');
    const selfie_ = this.assertImage(selfie, 'صورة السلفي');
    await this.assertCivilIdFree(civilIdNumber, user.identityId);

    const folder = `provider-id-checks/${user.identityId}`;
    const keys: string[] = [];
    try {
      for (const [f, kind] of [
        [front!, front_],
        [back!, back_],
        [selfie!, selfie_],
      ] as const) {
        keys.push(
          await this.storage.uploadPrivate(
            f.buffer,
            folder,
            `.${STORY_IMAGE_TYPES[kind]}`,
            kind,
          ),
        );
      }
    } catch (error) {
      await Promise.all(keys.map((k) => this.storage.deleteKey(k)));
      throw error;
    }
    // The bucket is public except for the prefixes its policy lists: civil
    // ID images are never kept where anyone could read them
    if (await this.storage.isPubliclyReadable(keys[0])) {
      await Promise.all(keys.map((k) => this.storage.deleteKey(k)));
      throw new ServiceUnavailableException(PRIVATE_STORAGE_MISSING);
    }

    const previous = await this.latestCheck(user.identityId);
    const check = await this.prisma.$transaction(async (tx) => {
      // A check not sent yet is replaced; a reviewed one stays as a record
      if (previous?.status === 'DRAFT') {
        await tx.providerIdentityCheck.delete({ where: { id: previous.id } });
      }
      return tx.providerIdentityCheck.create({
        data: {
          identityId: user.identityId,
          civilIdNumber,
          civilIdExpiry: dto.civilIdExpiry ? new Date(dto.civilIdExpiry) : null,
          frontKey: keys[0],
          backKey: keys[1],
          selfieKey: keys[2],
          declarationAt: new Date(),
          status: 'DRAFT',
        },
      });
    });
    if (previous?.status === 'DRAFT') await this.deleteImages(previous);
    return { id: check.id, status: check.status };
  }

  /**
   * «إرسال الطلب»: the profile and the ID check go to the admins. Needs the
   * name, a trade, at least one service and area, and a check with photos.
   */
  async submit(user: RequestUser) {
    const current = await this.ownData(user);
    if (!EDITABLE.includes(current.status)) {
      throw new BadRequestException('طلبك قيد المراجعة أو تمت مراجعته');
    }
    const missing: string[] = [];
    if (!current.services.length) missing.push('الخدمات');
    if (!current.serviceAreas.length) missing.push('مناطق الخدمة');
    const check = await this.latestCheck(user.identityId);
    const checkReady =
      !!check &&
      (check.status === 'APPROVED' ||
        (check.status === 'DRAFT' &&
          !!(check.frontKey && check.backKey && check.selfieKey)));
    if (!checkReady) missing.push('تحقق الهوية');
    if (missing.length) {
      throw new BadRequestException(`أكمل قبل الإرسال: ${missing.join('، ')}`);
    }
    await this.assertCivilIdFree(check!.civilIdNumber, user.identityId);

    await this.prisma.$transaction([
      this.prisma.providerIdentityData.update({
        where: { identityId: user.identityId },
        data: {
          status: 'PENDING',
          submittedAt: new Date(),
          reviewIssues: Prisma.DbNull,
        },
      }),
      ...(check!.status === 'DRAFT'
        ? [
            this.prisma.providerIdentityCheck.update({
              where: { id: check!.id },
              data: { status: 'PENDING', submittedAt: new Date() },
            }),
          ]
        : []),
    ]);
    return this.mine(user.identityId);
  }

  // --- helpers ---

  /** The caller's provider profile; only while acting as that provider. */
  private async ownData(user: RequestUser) {
    if (user.identityType !== IdentityType.PROVIDER) {
      throw new ForbiddenException('هذه الخدمة لمزودي الخدمة فقط');
    }
    const data = await this.prisma.providerIdentityData.findUnique({
      where: { identityId: user.identityId },
    });
    if (!data) throw new NotFoundException('ملف مزود الخدمة غير موجود');
    return data;
  }

  private latestCheck(identityId: string) {
    return this.prisma.providerIdentityCheck.findFirst({
      where: { identityId },
      orderBy: { createdAt: 'desc' },
    });
  }

  private assertTrades(
    mainTrade: string,
    extra: string[] | undefined,
    services: string[] | undefined,
  ) {
    const all = [mainTrade, ...(extra ?? [])];
    if (!all.every(isTradeId)) {
      throw new BadRequestException('مجال التخصص غير صالح');
    }
    const allowed = serviceIdsOf(all);
    if ((services ?? []).some((s) => !allowed.has(s))) {
      throw new BadRequestException('خدمة لا تتبع التخصصات المختارة');
    }
  }

  private extraTrades(mainTrade: string, trades: string[] | undefined) {
    return [...new Set((trades ?? []).filter((t) => t !== mainTrade))];
  }

  private workingHoursOf(input: unknown) {
    if (input === undefined) return undefined;
    const parsed = parseWorkingHours(input);
    return parsed === null
      ? Prisma.DbNull
      : (parsed as unknown as Prisma.InputJsonValue);
  }

  /** A real photo (by its bytes, not what the client said), not too big. */
  private assertImage(file: Express.Multer.File | undefined, what: string) {
    if (!file?.buffer?.length) throw new BadRequestException(`${what} مطلوبة`);
    if (file.size > PROVIDER_IMAGE_MAX_BYTES) {
      throw new BadRequestException(`${what}: الحد الأقصى 8 ميغابايت`);
    }
    const probed = probeImage(file.buffer);
    if (!probed) {
      throw new BadRequestException(`${what}: يجب أن تكون صورة JPG أو PNG`);
    }
    return probed.type;
  }

  private async assertCivilIdFree(civilIdNumber: string, identityId: string) {
    const taken = await this.prisma.providerIdentityCheck.findFirst({
      where: {
        civilIdNumber,
        identityId: { not: identityId },
        status: { in: HOLDS_CIVIL_ID },
      },
      select: { id: true },
    });
    if (taken) {
      throw new ConflictException('هذا الرقم المدني مسجل لمزود خدمة آخر');
    }
  }

  private async deleteImages(check: ProviderIdentityCheck) {
    await Promise.all(
      [check.frontKey, check.backKey, check.selfieKey]
        .filter((k): k is string => !!k)
        .map((k) => this.storage.deleteKey(k)),
    );
  }
}
