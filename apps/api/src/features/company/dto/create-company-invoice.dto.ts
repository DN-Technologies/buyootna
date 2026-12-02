import { Transform, Type } from 'class-transformer';
import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsDateString,
  IsInt,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  MaxLength,
  Min,
  MinLength,
  ValidateNested,
} from 'class-validator';
import { trim } from '../../../core/validators/trim.transform';
import {
  cleanEmail,
  cleanPhone,
} from '../../company-clients/dto/client-contact';

/** Outside client only: send the private link by email and/or SMS. */
export class InvoiceSendChoiceDto {
  @IsOptional()
  @IsBoolean()
  email?: boolean;

  @IsOptional()
  @IsBoolean()
  sms?: boolean;
}

export class CreateInvoiceItemDto {
  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'اسم البند مطلوب' })
  @MaxLength(100, { message: 'اسم البند يجب ألا يتجاوز 100 حرف' })
  name: string;

  @IsNumber({}, { message: 'السعر غير صالح' })
  @Min(0, { message: 'السعر يجب أن يكون أكبر من صفر' })
  price: number;

  @IsInt({ message: 'الكمية غير صالحة' })
  @Min(1, { message: 'الكمية يجب أن تكون 1 على الأقل' })
  qty: number;
}

export class CreateCompanyInvoiceDto {
  // One of the company's accepted requests: the invoice goes to that
  // client's account (فواتير الخدمات) and their name is used
  @IsOptional()
  @IsUUID('4', { message: 'الطلب غير صالح' })
  requestId?: string;

  // «قائمة العملاء» entry the invoice is for (a persona or an outside
  // client); or a persona the company dealt with (identityId)
  @IsOptional()
  @IsUUID('4', { message: 'العميل غير صالح' })
  clientId?: string;

  @IsOptional()
  @IsUUID('4', { message: 'العميل غير صالح' })
  identityId?: string;

  // An outside client's contact (with clientName), and whether to save
  // them to «قائمة العملاء»
  @IsOptional()
  @Transform(cleanPhone)
  @IsString()
  @MaxLength(20)
  clientPhone?: string;

  @IsOptional()
  @Transform(cleanEmail)
  @IsString()
  @MaxLength(120)
  clientEmail?: string;

  @IsOptional()
  @IsBoolean()
  saveToClients?: boolean;

  // Outside client: send by email / SMS (else just create)
  @IsOptional()
  @ValidateNested()
  @Type(() => InvoiceSendChoiceDto)
  send?: InvoiceSendChoiceDto;

  // «الاسم في الفاتورة» (the client's name by default). A client outside
  // the app, by name; required (by the service) when there's no client
  @IsOptional()
  @Transform(trim)
  @IsString({ message: 'اسم العميل مطلوب' })
  @MinLength(1, { message: 'اسم العميل مطلوب' })
  @MaxLength(100, { message: 'اسم العميل يجب ألا يتجاوز 100 حرف' })
  clientName?: string;

  @Transform(trim)
  @IsString()
  @MinLength(1, { message: 'عنوان الفاتورة مطلوب' })
  @MaxLength(100, { message: 'عنوان الفاتورة يجب ألا يتجاوز 100 حرف' })
  title: string;

  @Transform(trim)
  @IsString()
  @IsOptional()
  @MaxLength(50, { message: 'كفالة الخدمة يجب ألا تتجاوز 50 حرفاً' })
  warrantyMonths?: string;

  @IsDateString({}, { message: 'تاريخ الاصدار غير صالح' })
  issueDate: string;

  // «تاريخ الاستحقاق»: not before the issue date (checked by the service)
  @IsOptional()
  @IsDateString({}, { message: 'تاريخ الاستحقاق غير صالح' })
  dueDate?: string;

  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100, { message: 'اسم المشروع يجب ألا يتجاوز 100 حرف' })
  project?: string;

  // «الموقع» of the client, as the company typed it
  @IsOptional()
  @Transform(trim)
  @IsString()
  @MaxLength(100, { message: 'موقع العميل يجب ألا يتجاوز 100 حرف' })
  clientLocation?: string;

  @IsArray()
  @ArrayMinSize(1, { message: 'يجب إضافة بند واحد على الأقل' })
  @ValidateNested({ each: true })
  @Type(() => CreateInvoiceItemDto)
  items: CreateInvoiceItemDto[];

  @IsNumber({}, { message: 'قيمة الخصم غير صالحة' })
  @Min(0, { message: 'قيمة الخصم يجب أن تكون أكبر من صفر' })
  @IsOptional()
  discount?: number;
}
