import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import {
  IsBoolean, IsEmail, IsIn, IsInt, IsNotEmpty, IsOptional,
  IsString, Max, MaxLength, Min, MinLength,
} from 'class-validator';

export const advisorStatuses = ['ACTIVE', 'INACTIVE'] as const;

export class AdvisorDto {
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(200) nameEn!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(200) nameBn!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(200) designationEn!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(200) designationBn!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(300) organizationEn!: string;
  @IsString() @IsNotEmpty() @MinLength(2) @MaxLength(300) organizationBn!: string;
  @IsOptional() @IsEmail() @MaxLength(254) email?: string;
  @IsOptional() @IsBoolean() emailPublic?: boolean;
  @IsOptional() @IsString() @MaxLength(3_000_000) photoData?: string;
  @IsOptional() @IsString() @MaxLength(50) photoMime?: string;
  @IsOptional() @IsBoolean() removePhoto?: boolean;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(9999) displayOrder?: number;
  @IsIn(advisorStatuses) status!: string;
}
export class AdvisorUpdateDto extends PartialType(AdvisorDto) {}
export class AdvisorQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsIn(['all', ...advisorStatuses]) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}
