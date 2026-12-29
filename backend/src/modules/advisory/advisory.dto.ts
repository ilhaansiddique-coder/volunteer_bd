import {
  IsBoolean,
  IsEmail,
  IsIn,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

const STATUSES = ['ACTIVE', 'INACTIVE'];

export class AdvisoryMemberDto {
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameBn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designationEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designationBn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  organizationEn!: string;

  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  organizationBn!: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsBoolean()
  emailPublic?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2_800_000)
  photo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  displayOrder?: number;

  @IsOptional()
  @IsIn(STATUSES)
  status?: string;
}

export class UpdateAdvisoryMemberDto {
  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  nameBn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designationEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  designationBn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  organizationEn?: string;

  @IsOptional()
  @IsString()
  @IsNotEmpty()
  @MaxLength(160)
  organizationBn?: string;

  @IsOptional()
  @IsEmail()
  @MaxLength(254)
  email?: string;

  @IsOptional()
  @IsBoolean()
  emailPublic?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(2_800_000)
  photo?: string;

  @IsOptional()
  @IsInt()
  @Min(0)
  @Max(9999)
  displayOrder?: number;

  @IsOptional()
  @IsIn(STATUSES)
  status?: string;
}
