import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export const noticeStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
const booleanValue = ({ value, obj, key }: { value: unknown; obj: Record<string, unknown>; key: string }) => {
  const original = obj[key] ?? value;
  return original === 'true' ? true : original === 'false' ? false : original;
};
export class NoticeCategoryDto {
  @IsString() @MinLength(2) @MaxLength(150) nameEn!: string;
  @IsString() @MinLength(2) @MaxLength(150) nameBn!: string;
  @IsOptional() @Transform(booleanValue) @IsBoolean() active?: boolean;
}
export class NoticeCategoryUpdateDto extends PartialType(NoticeCategoryDto) {}
export class NoticeStatusDto {
  @IsIn(noticeStatuses) status!: string;
}

export class NoticeDto {
  @IsString() @MinLength(2) @MaxLength(250) titleEn!: string;
  @IsOptional() @IsString() @MaxLength(250) titleBn?: string;
  @IsOptional() @IsString() @MaxLength(10000) contentEn?: string;
  @IsOptional() @IsString() @MaxLength(10000) contentBn?: string;
  @IsString() @MinLength(1) @MaxLength(100) category!: string;
  @IsDateString() publishedAt!: string;
  @IsIn(noticeStatuses) status!: string;
  @IsOptional() @Transform(booleanValue) @IsBoolean() pinned?: boolean;
  @IsOptional() @ValidateIf((_, value) => value !== '') @IsDateString() expiresAt?: string;
}
export class NoticeUpdateDto extends PartialType(NoticeDto) {}
export class NoticeQueryDto {
  @IsOptional() @IsString() @MaxLength(200) q?: string;
  @IsOptional() @IsString() @MaxLength(100) category?: string;
  @IsOptional() @IsIn(['all', ...noticeStatuses]) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) @Max(9999) year?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(12) month?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;
}
