import { Transform } from 'class-transformer';
import { IsBoolean, IsEmail, IsIn, IsNotEmpty, IsNumberString, IsOptional, IsString, Matches, MaxLength } from 'class-validator';

export class SubscribeDto {
  @IsEmail()
  email!: string;
}

export class ContactDto {
  @IsString()
  @IsNotEmpty()
  name!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  subject?: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(5000)
  message!: string;
}

export class DonationDto {
  @Transform(({ value }) => typeof value === 'string' ? value.trim().toUpperCase() || undefined : value)
  @IsOptional()
  @IsString()
  @Matches(/^[A-Z0-9][A-Z0-9-]{2,63}$/, { message: 'Please enter a valid member ID, for example VBT-A1B2C3' })
  memberId?: string;

  @IsOptional()
  @IsString()
  name?: string;

  @IsString()
  @IsNotEmpty()
  phoneOrEmail!: string;

  @IsNumberString()
  amount!: string;

  @IsOptional()
  @IsString()
  @IsIn(['REGULAR', 'ZAKAT', 'QURBANI', 'MEMBERSHIP'])
  type?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  fundId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  activityId?: string;

  @IsOptional()
  @IsBoolean()
  feeCovered?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  paymentCategory?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  paymentChannel?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  accountNumberPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  paymentTrxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  paidAt?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;
}

export class ApplicationDto {
  @IsString()
  @IsNotEmpty()
  @IsIn(['membership', 'volunteer', 'career'])
  type!: string;

  @IsString()
  @IsNotEmpty()
  fullName!: string;

  @IsEmail()
  email!: string;

  @IsOptional()
  @IsString()
  phone?: string;

  @IsOptional()
  @IsString()
  address?: string;

  @IsOptional()
  data?: Record<string, unknown>;
}
