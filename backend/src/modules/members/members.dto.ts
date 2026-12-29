import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsNotEmpty,
  IsNumber,
  IsNumberString,
  IsObject,
  IsOptional,
  IsString,
  MaxLength,
  Min,
  MinLength,
} from 'class-validator';

const BLOOD_GROUPS = ['A+', 'A-', 'B+', 'B-', 'AB+', 'AB-', 'O+', 'O-'];
const GENDERS = ['Male', 'Female', 'Other'];

export class MembershipDonationQuoteDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(254)
  phoneOrEmail!: string;

  @IsOptional()
  @IsString()
  @MaxLength(64)
  memberId?: string;

  @IsOptional()
  @IsString()
  @IsIn(['MONTHLY', 'ANNUAL'])
  billingCycle?: 'MONTHLY' | 'ANNUAL';
}

export class MembershipDonationPaymentDto extends MembershipDonationQuoteDto {
  @IsNumberString()
  expectedAmount!: string;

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
  accountPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  trxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;
}

export class ClubApplicationDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  details!: string;
}

export class ClubApplicationStatusDto {
  @IsString()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status!: 'PENDING' | 'APPROVED' | 'REJECTED';

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  note?: string;
}

export class MemberChatMessageDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(2000)
  body!: string;
}

export class MemberCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  category!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  mobile?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  fatherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  motherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  nidNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  birthDate?: string;

  @IsOptional()
  @IsString()
  @IsIn(GENDERS)
  gender?: string;

  @IsOptional()
  @IsString()
  @IsIn(BLOOD_GROUPS)
  bloodGroup?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  presentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  permanentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  education?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  profession?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  institution?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContact?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  emergencyMobile?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  volunteerExperience?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  fbLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4_000_000)
  photo?: string;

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
  accountPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  trxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;

  @IsBoolean()
  consent!: boolean;

  @IsString()
  @IsNotEmpty()
  @MinLength(6)
  @MaxLength(128)
  password!: string;
}

export class MemberUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(40)
  category?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  fullName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  mobile?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  fatherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  motherName?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  nidNo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(20)
  birthDate?: string;

  @IsOptional()
  @IsString()
  @IsIn(GENDERS)
  gender?: string;

  @IsOptional()
  @IsString()
  @IsIn(BLOOD_GROUPS)
  bloodGroup?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  presentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  permanentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  education?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  profession?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  institution?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  emergencyContact?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  emergencyMobile?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  volunteerExperience?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  fbLink?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4_000_000)
  photo?: string | null;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsString()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  fee?: number;

  @IsOptional()
  @IsString()
  @IsIn(['ANNUAL', 'LIFETIME'])
  billingCycle?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  validUntil?: string | null;

  @IsOptional()
  @IsString()
  @IsIn(['NOT_REQUIRED', 'PENDING_VERIFICATION', 'AUTHORIZED', 'REJECTED'])
  verificationStatus?: string;
}

export class MemberPayFeeDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(60)
  ref!: string;

  @IsOptional()
  @IsString()
  @IsIn(['INITIAL', 'RENEWAL'])
  type?: string;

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
  accountPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  trxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;
}

export class AdminMemberPaymentDto {
  @IsOptional()
  @IsString()
  @IsIn(['INITIAL', 'RENEWAL'])
  type?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  amount?: number;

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
  accountPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  trxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;

  @IsOptional()
  @IsBoolean()
  autoAuthorize?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RegistrationCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  mobile!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  emergency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organization?: string;

  @IsOptional()
  @IsString()
  @IsIn(BLOOD_GROUPS)
  bloodGroup?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  reference?: string;

  @IsOptional()
  @IsString()
  @MaxLength(300)
  fbProfile?: string;

  @IsOptional()
  @IsString()
  @MaxLength(4_000_000)
  photo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  paymentType?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  bkashTrxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(6_000_000)
  receipt?: string;

  @IsOptional()
  @IsBoolean()
  consent?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  tag?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  activityId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  tierId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  tierName?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  ticketAmount?: number;

  @IsOptional()
  @IsNumber()
  @Min(0)
  donationAmount?: number;

  @IsOptional()
  @IsBoolean()
  feeCovered?: boolean;

  @IsOptional()
  @IsObject()
  answers?: Record<string, unknown>;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  tributeName?: string;

  @IsOptional()
  @IsBoolean()
  newsletterOptIn?: boolean;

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
  accountPaidTo?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  senderAccount?: string;
}

export class MemberStatusDto {
  @IsString()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RegistrationStatusDto {
  @IsString()
  @IsIn(['NEW', 'WAITLISTED', 'APPROVED', 'REJECTED'])
  status!: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  note?: string;
}

export class RegistrationCheckInDto {
  @IsOptional()
  @IsBoolean()
  checkedIn?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  code?: string;
}

export class RegistrationUpdateDto {
  @IsOptional()
  @IsString()
  @MaxLength(120)
  name?: string;

  @IsOptional()
  @IsString()
  @MaxLength(30)
  mobile?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  emergency?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  organization?: string;

  @IsOptional()
  @IsString()
  @MaxLength(400)
  address?: string;

  @IsOptional()
  @IsString()
  @MaxLength(80)
  bkashTrxId?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;
}

export class AdminMemberCreateDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(40)
  category!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  fullName!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(30)
  mobile!: string;

  @IsOptional()
  @IsString()
  @MinLength(6)
  @MaxLength(128)
  password?: string;

  @IsOptional()
  @IsEmail()
  email?: string;

  @IsOptional()
  @IsString()
  @IsIn(['PENDING', 'APPROVED', 'REJECTED'])
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  adminNote?: string;

  @IsOptional()
  @IsString()
  @MaxLength(3000)
  presentAddress?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  profession?: string;

  @IsOptional()
  @IsString()
  @IsIn(GENDERS)
  gender?: string;

  @IsOptional()
  @IsString()
  @IsIn(BLOOD_GROUPS)
  bloodGroup?: string;
}

export class TrusteeAssignmentDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designation!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  designationBn?: string;

  @IsOptional()
  @IsString()
  @MaxLength(200)
  company?: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  email?: string;

  @IsOptional()
  @IsString()
  @MaxLength(40)
  phone?: string;

  @IsOptional()
  @IsNumber()
  @Min(0)
  displayOrder?: number;
}
