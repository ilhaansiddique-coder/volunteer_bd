import {
  IsDefined,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsOptional,
  IsString,
  MaxLength,
  MinLength,
} from 'class-validator';

export class LoginDto {
  @IsEmail()
  email!: string;

  @IsString()
  @IsNotEmpty()
  password!: string;
}

export class ChangePasswordDto {
  @IsString()
  @IsNotEmpty()
  currentPassword!: string;

  @IsString()
  @MinLength(6)
  @MaxLength(128)
  newPassword!: string;
}

export class SettingUpsertDto {
  @IsDefined()
  value!: unknown;
}

export class DonationStatusDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  confirmedMemberId?: string;

  @IsString()
  @IsIn(['PENDING', 'CONFIRMED', 'REJECTED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  fundId?: string;
}

export class ApplicationStatusDto {
  @IsString()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class ContactStatusDto {
  @IsString()
  @IsIn(['NEW', 'REPLIED', 'ARCHIVED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class PaymentVerifyDto {
  @IsOptional()
  @IsString()
  @MaxLength(64)
  confirmedMemberId?: string;

  @IsString()
  @IsIn(['AUTHORIZE', 'REJECT'])
  action!: 'AUTHORIZE' | 'REJECT';

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  fundId?: string;
}
