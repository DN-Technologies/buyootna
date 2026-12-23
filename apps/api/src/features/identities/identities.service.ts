import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from 'src/core/prisma/prisma.service';
import { assertCleanContent } from 'src/core/content-filter/content-filter';
import { assertNameNotReserved } from 'src/core/content-filter/reserved-names';
import { IdentityType, Prisma } from '@prisma/client';
import { StorageService } from 'src/core/storage/storage.service';
import { grantTrialIfNew } from '../company-subscriptions/company-subscription.rules';
import {
  CreateIndividualIdentityDto,
  CreateCompanyIdentityDto,
  CreateOfficeIdentityDto,
  UpdateIndividualIdentityDto,
  UpdateCompanyIdentityDto,
  UpdateOfficeIdentityDto,
} from './dto';
import {
  assertSpecialtyChangeAllowed,
  assertLicenseAvailable,
  assertNoPersonaOfType,
  lockKeys,
  normalizeLicenseNumber,
  rethrowAsConflict,
  assertVerifiedFieldsUnchanged,
} from './persona-rules';
import { ABOUT_MAX_LENGTH } from '../../common/utils/location.util';
import { parseWorkingHours } from '../../common/utils/working-hours.util';
import { TERMS_VERSION } from '../auth/dto/terms-acceptance.dto';
import { withProviderIdImagesDeleted } from '../providers/provider-id-images';

type ProviderType = Extract<IdentityType, 'COMPANY' | 'OFFICE'>;

// The company/office fields both signup paths collect (files resolved to URLs)
export interface ProviderPersonaData {
  name: string;
  // A company signs up without one (it comes with «طلب التوثيق»)
  licenseNumber?: string;
  services?: string;
  hqLocation?: string;
  serviceAreas?: string;
  about?: string;
  licenseActivity?: string;
  licenseExpiry?: string;
  logoUrl?: string | null;
  licenseFileUrl?: string | null;
  latitude?: number | string;
  longitude?: number | string;
  specialty?: string;
}

const UPLOAD_FOLDERS: Record<
  ProviderType,
  { logo: string; license: string; cover: string }
> = {
  COMPANY: {
    logo: 'company-logos',
    license: 'company-licenses',
    cover: 'company-covers',
  },
  OFFICE: {
    logo: 'office-logos',
    license: 'office-licenses',
    cover: 'office-covers',
  },
};

// A profile cover: a photo, at most 5 MB (the app sends ~1500×500 JPEG)
const COVER_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const COVER_MAX_BYTES = 5 * 1024 * 1024;

const IDENTITY_INCLUDE = {
  individualData: {
    select: {
      id: true,
      name: true,
      whatsapp: true,
      avatarUrl: true,
    },
  },
  companyData: {
    select: {
      id: true,
      name: true,
      services: true,
      hqLocation: true,
      serviceAreas: true,
      about: true,
      licenseActivity: true,
      licenseNumber: true,
      licenseExpiry: true,
      logoUrl: true,
      coverUrl: true,
      licenseFileUrl: true,
      latitude: true,
      longitude: true,
      specialty: true,
      isVerified: true,
      status: true,
    },
  },
  officeData: {
    select: {
      id: true,
      name: true,
      services: true,
      hqLocation: true,
      about: true,
      licenseActivity: true,
      licenseNumber: true,
      licenseExpiry: true,
      logoUrl: true,
      coverUrl: true,
      licenseFileUrl: true,
      latitude: true,
      longitude: true,
      isVerified: true,
      status: true,
    },
  },
  // «مزود خدمة فردي»: its name, photo and review status (the rest through
  // GET /providers/me)
  providerData: {
    select: { name: true, avatarUrl: true, status: true },
  },
};

// A map coordinate from JSON (a number) or a multipart body (text);
// undefined when absent or not a number, so the stored one is kept
const toCoordinate = (value: unknown): number | undefined => {
  if (value === undefined || value === null || value === '') return undefined;
  const n = typeof value === 'number' ? value : Number(value);
  return Number.isFinite(n) ? n : undefined;
};

@Injectable()
export class IdentitiesService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly storageService: StorageService,
  ) {}

  // List all identities for a user
  async findAll(userId: string) {
    return this.prisma.identity.findMany({
      where: { userId },
      include: IDENTITY_INCLUDE,
      orderBy: { createdAt: 'asc' },
    });
  }

  // Get active identity
  async findCurrent(userId: string, identityId: string) {
    const identity = await this.prisma.identity.findFirst({
      where: {
        id: identityId,
        userId,
      },
      include: IDENTITY_INCLUDE,
    });

    if (!identity) {
      throw new NotFoundException('الهوية غير موجودة');
    }

    return identity;
  }

  // Get identity by ID (with ownership check)
  async findOne(userId: string, identityId: string) {
    const identity = await this.prisma.identity.findFirst({
      where: {
        id: identityId,
        userId,
      },
      include: IDENTITY_INCLUDE,
    });

    if (!identity) {
      throw new NotFoundException('الهوية غير موجودة أو لا تنتمي لهذا الحساب');
    }

    return identity;
  }

  // Create individual identity
  async createIndividual(userId: string, dto: CreateIndividualIdentityDto) {
    assertNameNotReserved(dto.name);
    await assertNoPersonaOfType(this.prisma, userId, IdentityType.INDIVIDUAL);
    try {
      return await this.prisma.$transaction(async (tx) => {
        await lockKeys(tx, `persona:${userId}:INDIVIDUAL`);
        await assertNoPersonaOfType(tx, userId, IdentityType.INDIVIDUAL);
        const isFirstIdentity =
          (await tx.identity.count({ where: { userId } })) === 0;

        return tx.identity.create({
          data: {
            userId,
            type: IdentityType.INDIVIDUAL,
            isActive: isFirstIdentity,
            individualData: {
              create: {
                name: dto.name,
                whatsapp: dto.whatsapp,
                avatarUrl: dto.avatarUrl,
              },
            },
          },
          include: IDENTITY_INCLUDE,
        });
      });
    } catch (error) {
      rethrowAsConflict(error);
    }
  }

  // Add a company persona to an existing account (in-app onboarding)
  createCompany(
    userId: string,
    dto: CreateCompanyIdentityDto,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ) {
    return this.createProviderPersona(
      IdentityType.COMPANY,
      userId,
      dto,
      logoFile,
      licenseFile,
    );
  }

  // Add an office persona to an existing account (in-app onboarding)
  createOffice(
    userId: string,
    dto: CreateOfficeIdentityDto,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ) {
    return this.createProviderPersona(
      IdentityType.OFFICE,
      userId,
      dto,
      logoFile,
      licenseFile,
    );
  }

  /**
   * Checks the rules first (so a refused request never uploads anything),
   * then uploads the files, then creates the persona. If the write fails
   * the uploaded files are deleted again.
   */
  private async createProviderPersona(
    type: ProviderType,
    userId: string,
    dto: ProviderPersonaData,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ) {
    // Before any upload: a refused name leaves nothing behind
    assertNameNotReserved(dto.name);
    await assertNoPersonaOfType(this.prisma, userId, type);
    // A company may come without a licence (it comes with «طلب التوثيق»)
    if (dto.licenseNumber?.trim()) {
      await assertLicenseAvailable(
        this.prisma,
        normalizeLicenseNumber(dto.licenseNumber),
      );
    }

    const uploaded = await this.uploadProviderFiles(
      type,
      logoFile,
      licenseFile,
    );
    try {
      return await this.prisma.$transaction(async (tx) => {
        const isFirstIdentity =
          (await tx.identity.count({ where: { userId } })) === 0;
        return this.createProviderPersonaInTx(
          tx,
          type,
          userId,
          { ...dto, ...pickDefined(uploaded) },
          // The DTO only lets it through when ticked
          { isActive: isFirstIdentity, termsAccepted: true },
        );
      });
    } catch (error) {
      await this.deleteUploads(uploaded);
      rethrowAsConflict(error);
    }
  }

  /** Uploads the logo/licence files for a new company/office persona. */
  async uploadProviderFiles(
    type: ProviderType,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ): Promise<{ logoUrl?: string; licenseFileUrl?: string }> {
    const folders = UPLOAD_FOLDERS[type];
    const logoUrl = logoFile
      ? await this.storageService.uploadFile(logoFile, folders.logo)
      : undefined;
    try {
      const licenseFileUrl = licenseFile
        ? await this.storageService.uploadFile(licenseFile, folders.license)
        : undefined;
      return { logoUrl, licenseFileUrl };
    } catch (error) {
      await this.storageService.deleteFile(logoUrl);
      throw error;
    }
  }

  async deleteUploads(uploaded: { logoUrl?: string; licenseFileUrl?: string }) {
    await Promise.all([
      this.storageService.deleteFile(uploaded.logoUrl),
      this.storageService.deleteFile(uploaded.licenseFileUrl),
    ]);
  }

  /**
   * THE one place a company/office persona is created -- used by in-app
   * onboarding above and by direct signup (UsersRegistrationService) inside
   * its own transaction. Enforces one-per-type and platform-wide licence
   * uniqueness under per-key locks. A company or an office is approved
   * from the start (listed and usable at once; a company on its free
   * trial); the «موثق» badge comes with «طلب التوثيق» (owner: offices as
   * companies).
   */
  async createProviderPersonaInTx(
    tx: Prisma.TransactionClient,
    type: ProviderType,
    userId: string,
    data: ProviderPersonaData,
    // termsAccepted: the terms were ticked for this profile; recorded on it
    options: { isActive: boolean; termsAccepted?: boolean },
  ) {
    // Every company/office persona passes here (in-app and direct signup)
    assertNameNotReserved(data.name);
    const licenseNumber = data.licenseNumber?.trim()
      ? normalizeLicenseNumber(data.licenseNumber)
      : null;
    // Neither registers with its licence any more: it comes with «طلب
    // التوثيق». An older app build still sends an office's (see below)
    // «التخصص» (the services catalogue's مجال التخصص). Older app builds sent
    // only «النشاط», from the same list
    const specialty =
      data.specialty?.trim() || data.licenseActivity?.trim() || undefined;
    if (type === IdentityType.COMPANY && !specialty) {
      throw new BadRequestException('التخصص مطلوب');
    }
    await lockKeys(
      tx,
      `persona:${userId}:${type}`,
      ...(licenseNumber ? [`license:${licenseNumber}`] : []),
    );
    await assertNoPersonaOfType(tx, userId, type);
    if (licenseNumber) await assertLicenseAvailable(tx, licenseNumber);

    const common = {
      name: data.name,
      licenseNumber,
      services: data.services,
      hqLocation: data.hqLocation,
      about: data.about,
      licenseActivity: data.licenseActivity,
      licenseExpiry: data.licenseExpiry,
      logoUrl: data.logoUrl ?? null,
      licenseFileUrl: data.licenseFileUrl ?? null,
    };

    const identity = await tx.identity.create({
      data: {
        userId,
        type,
        isActive: options.isActive,
        ...(options.termsAccepted
          ? { termsAcceptedAt: new Date(), termsVersion: TERMS_VERSION }
          : {}),
        ...(type === IdentityType.COMPANY
          ? {
              companyData: {
                create: {
                  ...common,
                  // No admin wait for companies. `isVerified` (the badge)
                  // stays off until an admin has checked the licence
                  status: 'APPROVED',
                  serviceAreas: data.serviceAreas,
                  specialty,
                  latitude:
                    data.latitude !== undefined && data.latitude !== ''
                      ? Number(data.latitude)
                      : undefined,
                  longitude:
                    data.longitude !== undefined && data.longitude !== ''
                      ? Number(data.longitude)
                      : undefined,
                },
              },
            }
          : {
              officeData: {
                // Live at once, as a company; unverified until «طلب التوثيق»
                create: {
                  ...common,
                  status: 'APPROVED',
                  latitude: toCoordinate(data.latitude),
                  longitude: toCoordinate(data.longitude),
                },
              },
            }),
      },
      include: IDENTITY_INCLUDE,
    });

    if (type === IdentityType.COMPANY) {
      await grantTrialIfNew(tx, identity.id);
      return identity;
    }

    // An older app build sends the office's licence at sign-up: it becomes
    // its «طلب التوثيق», for the admin to review as any other
    if (licenseNumber && data.licenseFileUrl) {
      await tx.companyVerificationRequest.create({
        data: {
          identityId: identity.id,
          licenseNumber,
          licenseActivity: data.licenseActivity?.trim() || null,
          licenseExpiry: data.licenseExpiry?.trim() || null,
          licenseFileUrl: data.licenseFileUrl,
        },
      });
    }

    return identity;
  }

  // Update identity. Company/office updates may attach a new logo and/or
  // licence file -- they are uploaded first and, if the write fails, deleted
  // again (the same rule createProviderPersona follows: a failed request
  // never leaves files behind).
  async update(
    userId: string,
    identityId: string,
    dto:
      | UpdateIndividualIdentityDto
      | UpdateCompanyIdentityDto
      | UpdateOfficeIdentityDto,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
    coverFile?: Express.Multer.File,
  ) {
    const identity = await this.findOne(userId, identityId);

    // «صورة الغلاف»: a new cover, or «إزالة الغلاف» (multipart sends text)
    const rawRemove = (dto as { removeCover?: string | boolean }).removeCover;
    const removeCover = rawRemove === true || rawRemove === 'true';
    if (coverFile) {
      if (identity.type === IdentityType.INDIVIDUAL) {
        throw new BadRequestException('صورة الغلاف للشركات والمكاتب فقط');
      }
      if (!COVER_TYPES.includes(coverFile.mimetype)) {
        throw new BadRequestException(
          'صورة الغلاف يجب أن تكون JPG أو PNG أو WebP',
        );
      }
      if (coverFile.size > COVER_MAX_BYTES) {
        throw new BadRequestException('حجم صورة الغلاف أكبر من 5 ميجا');
      }
    }

    // The body is a union of three DTOs, which the global ValidationPipe
    // can't check, so the bio's length is checked here
    const about = (dto as UpdateCompanyIdentityDto | UpdateOfficeIdentityDto)
      .about;
    if (typeof about === 'string' && about.length > ABOUT_MAX_LENGTH) {
      throw new BadRequestException(
        `النبذة يجب ألا تتجاوز ${ABOUT_MAX_LENGTH} حرف`,
      );
    }
    assertCleanContent(dto.name, about);
    // A new name may not be «بيوتنا»'s; the one on file may be kept
    assertNameNotReserved(
      dto.name,
      identity.individualData?.name ??
        identity.companyData?.name ??
        identity.officeData?.name,
    );

    // مواعيد العمل, when sent: checked and normalised (400 if malformed)
    const rawHours = (dto as UpdateCompanyIdentityDto | UpdateOfficeIdentityDto)
      .workingHours;
    const parsedHours =
      rawHours === undefined ? undefined : parseWorkingHours(rawHours);
    const workingHours =
      parsedHours === undefined
        ? undefined
        : parsedHours === null
          ? Prisma.DbNull
          : (parsedHours as unknown as Prisma.InputJsonValue);

    // A company's or an office's licence changes only through «طلب
    // التوثيق» (reviewed before the «موثق» badge); edit profile can't
    // touch it (owner: offices as companies)
    const editsLicence = false;
    // A changed licence number must still be free platform-wide
    const nextLicense = editsLicence
      ? (dto as UpdateOfficeIdentityDto).licenseNumber
      : undefined;
    const licenseNumber = nextLicense
      ? normalizeLicenseNumber(nextLicense)
      : undefined;
    if (licenseNumber) {
      await assertLicenseAvailable(this.prisma, licenseNumber, identityId);
    }

    const licenceUpload = editsLicence ? licenseFile : undefined;
    const hasFiles =
      identity.type !== IdentityType.INDIVIDUAL &&
      !!(logoFile || licenceUpload);
    const uploaded = hasFiles
      ? await this.uploadProviderFiles(
          identity.type as ProviderType,
          logoFile,
          licenceUpload,
        )
      : {};
    const payload = hasFiles
      ? ({ ...dto, ...pickDefined(uploaded) } as typeof dto)
      : dto;

    // The cover in its folder; the old one is deleted once saved
    const isProvider = identity.type !== IdentityType.INDIVIDUAL;
    const previousCover =
      isProvider && (coverFile || removeCover)
        ? ((identity.type === IdentityType.COMPANY
            ? await this.prisma.companyIdentityData.findUnique({
                where: { identityId },
                select: { coverUrl: true },
              })
            : await this.prisma.officeIdentityData.findUnique({
                where: { identityId },
                select: { coverUrl: true },
              })
          )?.coverUrl ?? null)
        : null;
    const newCover =
      isProvider && coverFile
        ? await this.storageService.uploadFile(
            coverFile,
            UPLOAD_FOLDERS[identity.type as ProviderType].cover,
          )
        : undefined;
    const coverUrl = newCover ?? (removeCover ? null : undefined);

    try {
      if (identity.type === IdentityType.INDIVIDUAL) {
        const individualDto = payload as UpdateIndividualIdentityDto;
        await this.prisma.individualIdentityData.update({
          where: { identityId },
          data: {
            name: individualDto.name,
            whatsapp: individualDto.whatsapp,
            avatarUrl: individualDto.avatarUrl,
          },
        });
      } else if (identity.type === IdentityType.COMPANY) {
        const companyDto = payload as UpdateCompanyIdentityDto;
        // Multipart forms send "" for untouched fields: never clear it
        const specialty = companyDto.specialty?.trim() || undefined;
        const onFile = await this.prisma.companyIdentityData.findUnique({
          where: { identityId },
          select: { specialty: true, name: true, isVerified: true },
        });
        // A verified company keeps its name and «التخصص» (owner)
        if (onFile) {
          assertVerifiedFieldsUnchanged(onFile, {
            name: companyDto.name,
            specialty,
          });
        }
        await assertSpecialtyChangeAllowed(
          this.prisma,
          identityId,
          onFile?.specialty,
          specialty,
        );
        await this.prisma.companyIdentityData.update({
          where: { identityId },
          data: {
            name: companyDto.name,
            services: companyDto.services,
            hqLocation: companyDto.hqLocation,
            serviceAreas: companyDto.serviceAreas,
            about: companyDto.about,
            logoUrl: companyDto.logoUrl,
            coverUrl,
            // Multipart bodies carry the map point as text
            latitude: toCoordinate(companyDto.latitude),
            longitude: toCoordinate(companyDto.longitude),
            specialty,
            workingHours,
          },
        });
      } else if (identity.type === IdentityType.OFFICE) {
        const officeDto = payload as UpdateOfficeIdentityDto;
        await this.prisma.officeIdentityData.update({
          where: { identityId },
          data: {
            name: officeDto.name,
            services: officeDto.services,
            hqLocation: officeDto.hqLocation,
            // Multipart bodies carry the map point as text
            latitude: toCoordinate(officeDto.latitude),
            longitude: toCoordinate(officeDto.longitude),
            about: officeDto.about,
            logoUrl: officeDto.logoUrl,
            coverUrl,
            workingHours,
          },
        });
      }
    } catch (error) {
      if (uploaded.logoUrl || uploaded.licenseFileUrl) {
        await this.deleteUploads(uploaded);
      }
      if (newCover) await this.storageService.deleteFile(newCover);
      throw error;
    }

    // The replaced or removed cover leaves storage
    if (previousCover && coverUrl !== undefined && previousCover !== coverUrl) {
      await this.storageService.deleteFile(previousCover);
    }

    return this.findOne(userId, identityId);
  }

  // Delete identity
  async delete(userId: string, identityId: string) {
    const identity = await this.findOne(userId, identityId);

    // Count user's identities
    const identityCount = await this.prisma.identity.count({
      where: { userId },
    });

    // Cannot delete last identity
    if (identityCount === 1) {
      throw new BadRequestException('لا يمكن حذف آخر هوية لديك');
    }

    // Check if this identity has properties
    const propertyCount = await this.prisma.property.count({
      where: { identityId },
    });

    if (propertyCount > 0) {
      throw new BadRequestException(
        `لا يمكن حذف هذه الهوية لأنها تحتوي على ${propertyCount} عقار(ات). يرجى نقل أو حذف العقارات أولاً`,
      );
    }

    // If this was the active identity, activate another one
    if (identity.isActive) {
      const anotherIdentity = await this.prisma.identity.findFirst({
        where: {
          userId,
          id: { not: identityId },
        },
        orderBy: { createdAt: 'asc' },
      });

      if (anotherIdentity) {
        await this.prisma.identity.update({
          where: { id: anotherIdentity.id },
          data: { isActive: true },
        });
      }
    }

    // Delete the identity (cascade will delete profile data; a provider's
    // civil ID images are deleted from storage after it)
    await withProviderIdImagesDeleted(
      this.prisma,
      this.storageService,
      { identityId },
      () => this.prisma.identity.delete({ where: { id: identityId } }),
    );

    return { message: 'تم حذف الهوية بنجاح' };
  }

  // Get identity public profile (for viewing other users' profiles)
  async getPublicProfile(identityId: string) {
    const identity = await this.prisma.identity.findUnique({
      where: { id: identityId },
      include: {
        individualData: {
          select: {
            name: true,
            avatarUrl: true,
          },
        },
        companyData: {
          select: {
            name: true,
            services: true,
            hqLocation: true,
            serviceAreas: true,
            about: true,
            logoUrl: true,
            specialty: true,
            isVerified: true,
          },
        },
        officeData: {
          select: {
            name: true,
            services: true,
            hqLocation: true,
            about: true,
            logoUrl: true,
            isVerified: true,
          },
        },
        _count: {
          select: {
            properties: true,
            receivedReviews: true,
          },
        },
      },
    });

    if (!identity) {
      throw new NotFoundException('الهوية غير موجودة');
    }

    return identity;
  }
}

// Drops undefined keys so uploaded URLs only override what was actually sent
function pickDefined<T extends object>(obj: T): Partial<T> {
  return Object.fromEntries(
    Object.entries(obj).filter(([, v]) => v !== undefined),
  ) as Partial<T>;
}
