import {
  BadRequestException,
  HttpException,
  Injectable,
  InternalServerErrorException,
} from '@nestjs/common';
import { IdentityType, Prisma, Role } from '@prisma/client';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../../../core/prisma/prisma.service';
import { assertNameNotReserved } from '../../../core/content-filter/reserved-names';
import { TwilioService } from 'src/core/twilio/twilio.service';
import { EmailOtpService } from 'src/core/email-otp/email-otp.service';
import { PhoneRegistrationPendingService } from 'src/core/phone-registration/phone-registration-pending.service';
import { OtpRateLimiterService } from 'src/core/otp-rate-limiter/otp-rate-limiter.service';
import {
  checkUserExists,
  defaultLoginMethod,
  isEmail,
  isPhone,
} from '../../../core/utils/user.utils';
import { RegisterIndividualDto } from '../dto/register.dto';
import { RegisterCompanyDto } from '../../company/dto/register-company.dto';
import { RegisterOfficeDto } from '../../office/dto/register-office.dto';
import { IdentitiesService } from '../../identities/identities.service';
import { ProviderRegistrationPendingService } from './provider-registration-pending.service';
import {
  assertLicenseAvailable,
  normalizeLicenseNumber,
  rethrowAsConflict,
} from '../../identities/persona-rules';

@Injectable()
export class UsersRegistrationService {
  constructor(
    private readonly prisma: PrismaService,
    private readonly identitiesService: IdentitiesService,
    private readonly twilioService: TwilioService,
    private readonly emailOtpService: EmailOtpService,
    private readonly phoneRegistrationPendingService: PhoneRegistrationPendingService,
    private readonly providerPending: ProviderRegistrationPendingService,
    private readonly rateLimiter?: OtpRateLimiterService,
  ) {}

  // --- Register Individual ---
  // Neither email NOR phone identifiers create an account up front: the
  // signup details sit in a pending store until verify-otp succeeds (see
  // completeEmailRegistration / completePhoneRegistration), so an
  // abandoned/never-verified signup leaves zero DB rows — no admin-dashboard
  // pollution, no permanently squatted unique phone.
  async registerIndividual(dto: RegisterIndividualDto) {
    const email = isEmail(dto.identifier) ? dto.identifier : undefined;
    const phone = isPhone(dto.identifier) ? dto.identifier : undefined;

    // Before any code is sent: «بيوتنا»'s own names are reserved
    assertNameNotReserved(dto.name);
    await checkUserExists(this.prisma, email, phone);

    const hashedPassword = await bcrypt.hash(dto.password, 10);

    if (email) {
      try {
        await this.emailOtpService.sendRegistrationOtp(
          email,
          dto.name,
          hashedPassword,
        );
      } catch (error) {
        console.log(error);
        throw new InternalServerErrorException(
          'تعذر إرسال رمز التحقق إلى بريدك الإلكتروني. يرجى المحاولة مرة أخرى لاحقاً.',
        );
      }
      return {
        otpRequired: true,
        identifier: email,
        message: 'تم إرسال رمز التحقق إلى بريدك الإلكتروني',
      };
    }

    if (phone) {
      try {
        await this.twilioService.sendVerification(phone, 'SIGNUP');
        // Keyed by the raw identifier to match @OtpRequestRateLimit('identifier')
        // on the controller, which is what actually enforces the cooldown.
        this.rateLimiter?.recordRequest(dto.identifier);
      } catch (error) {
        console.log(error);
        throw new InternalServerErrorException(
          'تعذر إرسال رمز التحقق. يرجى المحاولة مرة أخرى لاحقاً.',
        );
      }
      this.phoneRegistrationPendingService.save(
        phone,
        dto.name,
        hashedPassword,
      );
      return {
        otpRequired: true,
        identifier: phone,
        message: 'تم إرسال رمز التحقق إلى هاتفك',
      };
    }

    throw new BadRequestException(
      'صيغة البريد الإلكتروني أو رقم الهاتف غير صحيحة',
    );
  }

  /**
   * Verifies a pending phone registration's OTP and, only on success,
   * actually creates the account. Called after verifyRegistrationOtp
   * confirmed the code with Twilio Verify.
   */
  async completePhoneRegistration(phone: string) {
    const pending = this.phoneRegistrationPendingService.consume(phone);
    if (!pending) {
      throw new BadRequestException('انتهت جلسة التسجيل، يرجى إعادة المحاولة');
    }

    // Re-check for a race: another registration (e.g. via a different
    // identifier path) could have taken this phone while the OTP was
    // pending.
    await checkUserExists(this.prisma, undefined, phone);

    return this.createIndividualAccount(
      undefined,
      phone,
      pending.name,
      pending.hashedPassword,
    );
  }

  /**
   * Verifies a pending email registration's OTP and, only on success,
   * actually creates the account. Called after registerIndividual sent the
   * OTP for an email identifier.
   */
  async completeEmailRegistration(email: string, otp: string) {
    const pending = this.emailOtpService.verifyAndConsume(email, otp);
    if (!pending) {
      throw new BadRequestException('رمز التحقق غير صحيح أو منتهي الصلاحية');
    }

    // Re-check for a race: another registration (e.g. via a different
    // identifier path) could have taken this email while the OTP was
    // pending.
    await checkUserExists(this.prisma, email, undefined);

    return this.createIndividualAccount(
      email,
      undefined,
      pending.name,
      pending.hashedPassword,
    );
  }

  private async createIndividualAccount(
    email: string | undefined,
    phone: string | undefined,
    name: string,
    hashedPassword: string,
  ) {
    try {
      // Transaction ensures both records are created, or neither are.
      const result = await this.prisma.$transaction(
        async (tx) => {
          const user = await tx.user.create({
            data: {
              email,
              phone,
              // Only the SMS-verified registration path passes a phone
              phoneVerifiedAt: phone ? new Date() : undefined,
              // Signs in with what it signed up with (changeable in Settings)
              loginMethod: defaultLoginMethod(email, phone),
              password: hashedPassword,
              role: Role.INDIVIDUAL,
              // Legacy field kept in sync with individualData.name below —
              // UsersProfileService.updateProfile does the same on updates.
              name,
            },
          });

          const profile = await tx.individualProfile.create({
            data: { userId: user.id },
          });

          // Create the Identity record auth/login relies on.
          await tx.identity.create({
            data: {
              userId: user.id,
              type: IdentityType.INDIVIDUAL,
              isActive: true,
              individualData: { create: { name } },
            },
          });

          return { user, profile };
        },
        { timeout: 15000 },
      );

      // Remove password from response
      const userWithoutPassword = { ...result.user };
      delete (userWithoutPassword as Partial<typeof userWithoutPassword>)
        .password;
      return { user: userWithoutPassword, profile: result.profile };
    } catch (error) {
      console.log(error);
      throw new InternalServerErrorException('حدث خطأ أثناء إنشاء الحساب');
    }
  }

  // --- Register Company ---
  registerCompany(
    dto: RegisterCompanyDto,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ) {
    return this.registerProvider(
      IdentityType.COMPANY,
      dto,
      logoFile,
      licenseFile,
    );
  }

  // --- Register Office ---
  registerOffice(
    dto: RegisterOfficeDto,
    logoFile?: Express.Multer.File,
    licenseFile?: Express.Multer.File,
  ) {
    return this.registerProvider(
      IdentityType.OFFICE,
      dto,
      logoFile,
      licenseFile,
    );
  }

  /**
   * Direct company/office signup, step 1: checks everything, uploads the
   * logo/licence and emails a code. Nothing is created until the code is
   * entered (completeProviderRegistration): QA found companies created with
   * a fake email and no proof at all, like an individual's signup now has.
   */
  private async registerProvider(
    type: typeof IdentityType.COMPANY | typeof IdentityType.OFFICE,
    dto: RegisterCompanyDto | RegisterOfficeDto,
    logoFile: Express.Multer.File | undefined,
    licenseFile: Express.Multer.File | undefined,
  ) {
    // One «البريد الإلكتروني أو رقم الهاتف»: the code goes to the email, or
    // by SMS to the phone (QA: two fields, where an individual has one)
    const email = dto.email?.trim() || undefined;
    const phone = dto.phone?.trim() || undefined;
    const byPhone = dto.verification === 'phone';
    const contact = byPhone ? phone : email;
    // Before any upload or code: «بيوتنا»'s own names are reserved
    assertNameNotReserved(dto.name);
    if (!contact) {
      throw new BadRequestException(
        byPhone ? 'رقم الهاتف مطلوب' : 'البريد الإلكتروني مطلوب',
      );
    }
    // The resend cooldown, here: the route's guard can't read a multipart
    // body (it's parsed after guards run)
    this.rateLimiter?.checkRequestLimit(contact);
    await checkUserExists(this.prisma, email, phone);
    // A company may sign up without a licence (it comes with «طلب التوثيق»)
    if (dto.licenseNumber?.trim()) {
      await assertLicenseAvailable(
        this.prisma,
        normalizeLicenseNumber(dto.licenseNumber),
      );
    }

    const uploaded = await this.identitiesService.uploadProviderFiles(
      type,
      logoFile,
      licenseFile,
    );
    const hashedPassword = await bcrypt.hash(dto.password, 10);

    // The form waits, without its password or the client's flag
    const data = Object.fromEntries(
      Object.entries(dto).filter(
        ([key]) => key !== 'password' && key !== 'verification',
      ),
    );
    try {
      if (byPhone) {
        await this.twilioService.sendVerification(contact, 'SIGNUP');
      } else {
        await this.emailOtpService.sendRegistrationOtp(
          contact,
          dto.name,
          hashedPassword,
        );
      }
      this.rateLimiter?.recordRequest(contact);
    } catch (error) {
      await this.identitiesService.deleteUploads(uploaded);
      console.log(error);
      throw new InternalServerErrorException(
        byPhone
          ? 'تعذر إرسال رمز التحقق. يرجى المحاولة مرة أخرى لاحقاً.'
          : 'تعذر إرسال رمز التحقق إلى بريدك الإلكتروني. يرجى المحاولة مرة أخرى لاحقاً.',
      );
    }
    // A signup started again replaces the old one: its files go
    const replaced = this.providerPending.save(contact, {
      type,
      data,
      hashedPassword,
      uploaded,
    });
    if (replaced) await this.identitiesService.deleteUploads(replaced.uploaded);

    return {
      otpRequired: true,
      identifier: contact,
      message: byPhone
        ? 'تم إرسال رمز التحقق إلى هاتفك'
        : 'تم إرسال رمز التحقق إلى بريدك الإلكتروني',
    };
  }

  /**
   * Direct company/office signup, step 2: the code proves the email (or, for
   * a sign-up by phone, the phone: Twilio Verify, as an individual's),
   * and only then are the login and the persona created, through
   * IdentitiesService -- the same path (and rules) as adding a company/
   * office in the app. Uploads are removed again if the write fails.
   */
  async completeProviderRegistration(
    type: typeof IdentityType.COMPANY | typeof IdentityType.OFFICE,
    contact: { email?: string; phone?: string },
    otp: string,
  ) {
    const email = contact.email?.trim() || undefined;
    const phone = contact.phone?.trim() || undefined;
    const key = email ?? phone;
    if (!key) {
      throw new BadRequestException('البريد الإلكتروني أو رقم الهاتف مطلوب');
    }
    if (email) {
      const code = this.emailOtpService.verifyAndConsume(email, otp);
      // Wrong guesses count towards the verify limit (the route's guard checks it)
      this.rateLimiter?.recordVerifyAttempt(email, !!code);
      if (!code) {
        throw new BadRequestException('رمز التحقق غير صحيح أو منتهي الصلاحية');
      }
    } else {
      // The route's guard keys on the email: the phone's limit is kept here
      this.rateLimiter?.checkVerifyLimit(key);
      if (!this.providerPending.has(key, type)) {
        this.rateLimiter?.recordVerifyAttempt(key, false);
        throw new BadRequestException(
          'انتهت جلسة التسجيل، يرجى إعادة المحاولة',
        );
      }
      const valid = await this.twilioService.checkVerification(key, otp);
      this.rateLimiter?.recordVerifyAttempt(key, valid);
      if (!valid) {
        throw new BadRequestException('رمز التحقق غير صحيح أو منتهي الصلاحية');
      }
    }
    const pending = this.providerPending.consume(key, type);
    if (!pending) {
      throw new BadRequestException('انتهت جلسة التسجيل، يرجى إعادة المحاولة');
    }
    const dto = pending.data as unknown as RegisterCompanyDto;
    const uploaded = pending.uploaded;
    const failureMessage =
      type === IdentityType.COMPANY
        ? 'حدث خطأ أثناء إنشاء حساب الشركة'
        : 'حدث خطأ أثناء إنشاء حساب المكتب';

    try {
      // Re-check: another signup may have taken these while the code waited
      await checkUserExists(this.prisma, dto.email, dto.phone);
      const result = await this.prisma.$transaction(async (tx) => {
        const user = await tx.user.create({
          data: {
            email: dto.email,
            phone: dto.phone,
            password: pending.hashedPassword,
            role: type === IdentityType.COMPANY ? Role.COMPANY : Role.OFFICE,
            loginMethod: defaultLoginMethod(dto.email, dto.phone),
            // The code just checked came by SMS to this phone: it is
            // verified, as for an individual (QA: a company's phone read
            // «غير موثق» in edit profile right after signing up with it)
            phoneVerifiedAt:
              !email && phone && dto.phone ? new Date() : undefined,
          },
        });

        const identity = await this.identitiesService.createProviderPersonaInTx(
          tx,
          type,
          user.id,
          { ...dto, ...uploaded },
          { isActive: true },
        );

        return { user, identity };
      });

      // Remove password from response
      const userWithoutPassword = { ...result.user };
      delete (userWithoutPassword as Partial<typeof userWithoutPassword>)
        .password;
      return {
        user: userWithoutPassword,
        profile: result.identity.companyData ?? result.identity.officeData,
      };
    } catch (error) {
      await this.identitiesService.deleteUploads(uploaded);
      if (error instanceof HttpException) throw error;
      if (isLicenseConflict(error)) rethrowAsConflict(error);
      console.log(error);
      throw new InternalServerErrorException(failureMessage);
    }
  }
}

// A licence number taken by a concurrent signup (unique index)
function isLicenseConflict(error: unknown) {
  return (
    error instanceof Prisma.PrismaClientKnownRequestError &&
    error.code === 'P2002' &&
    JSON.stringify(error.meta?.target ?? '').includes('licenseNumber')
  );
}
