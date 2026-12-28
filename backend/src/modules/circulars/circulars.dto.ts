import { PartialType } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, IsUrl, Matches, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export const VOLUNTEER_FOCUS_AREAS = ['SOCIAL', 'HUMANITARIAN', 'ENVIRONMENT', 'BLOOD_DONATION', 'DISASTER_RELIEF', 'OTHER'] as const;

export class CircularCreateDto {
  @IsString() @MinLength(1) @MaxLength(250) titleEn!: string;
  @IsString() @MinLength(1) @MaxLength(250) titleBn!: string;
  @IsString() @MinLength(1) @MaxLength(4000) descriptionEn!: string;
  @IsString() @MinLength(1) @MaxLength(4000) descriptionBn!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) publicationDate!: string;
  @Matches(/^\d{4}-\d{2}-\d{2}$/) deadline!: string;
  @IsIn(['DRAFT', 'PUBLISHED', 'CLOSED']) status!: 'DRAFT' | 'PUBLISHED' | 'CLOSED';
  @IsOptional() @IsBoolean() onlineEnabled?: boolean;
  @IsOptional() @IsIn(VOLUNTEER_FOCUS_AREAS) focusArea?: typeof VOLUNTEER_FOCUS_AREAS[number];
  @IsOptional() @IsString() @MaxLength(200) departmentEn?: string;
  @IsOptional() @IsString() @MaxLength(200) departmentBn?: string;
  @IsOptional() @ValidateIf((_obj, value) => value !== null && value !== '')
  @IsUrl({ protocols: ['http', 'https'], require_protocol: true }) @MaxLength(2000)
  applicationUrl?: string | null;
  @IsOptional() @IsString() @MaxLength(250) pdfName?: string;
  @IsOptional() @IsString() pdfData?: string;
  @IsOptional() @IsBoolean() removePdf?: boolean;
}

export class CircularUpdateDto extends PartialType(CircularCreateDto) {}

export class CircularQueryDto {
  @IsOptional() @IsIn(VOLUNTEER_FOCUS_AREAS) focusArea?: typeof VOLUNTEER_FOCUS_AREAS[number];
  @IsOptional() @IsString() @MaxLength(200) department?: string;
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsIn(['all', 'open', 'closed', 'draft', 'published']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}
