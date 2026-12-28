import { Transform, Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, IsUrl, Max, MaxLength, Min, MinLength, ValidateIf } from 'class-validator';

export const coverageStatuses = ['DRAFT', 'PUBLISHED', 'ARCHIVED'] as const;
const booleanValue = ({ value, obj, key }: { value: unknown; obj: Record<string, unknown>; key: string }) => {
  const original = obj[key] ?? value;
  return original === 'true' ? true : original === 'false' ? false : original;
};
export class MediaSourceDto {
  @IsString() @MinLength(2) @MaxLength(160) nameEn!: string;
  @IsOptional() @IsString() @MaxLength(160) nameBn?: string;
  @IsString() @MinLength(1) @MaxLength(100) mediaType!: string;
  @IsOptional() @Transform(booleanValue) @IsBoolean() removeLogo?: boolean;
}
export class MediaSourceUpdateDto extends PartialType(MediaSourceDto) {}
export class MediaTypeDto {
  @IsString() @MinLength(2) @MaxLength(160) nameEn!: string;
  @IsOptional() @IsString() @MaxLength(160) nameBn?: string;
}
export class MediaTypeUpdateDto extends PartialType(MediaTypeDto) {}
export class MediaCoverageDto {
  @IsString() @MinLength(1) @MaxLength(100) sourceId!: string;
  @IsDateString() publishedOn!: string;
  @IsString() @MinLength(3) @MaxLength(300) headlineEn!: string;
  @IsOptional() @IsString() @MaxLength(300) headlineBn?: string;
  @IsString() @MinLength(3) @MaxLength(10000) descriptionEn!: string;
  @IsOptional() @IsString() @MaxLength(10000) descriptionBn?: string;
  @IsOptional() @ValidateIf((_, value) => value !== '') @IsUrl({ protocols: ['https'], require_protocol: true }) @MaxLength(2000) newsUrl?: string;
  @IsIn(coverageStatuses) status!: string;
  @IsOptional() @Transform(booleanValue) @IsBoolean() featured?: boolean;
  @IsOptional() @Transform(booleanValue) @IsBoolean() removeLogo?: boolean;
}
export class MediaCoverageUpdateDto extends PartialType(MediaCoverageDto) {}
export class MediaCoverageQueryDto {
  @IsOptional() @IsString() @MaxLength(200) q?: string;
  @IsOptional() @IsString() @MaxLength(100) mediaType?: string;
  @IsOptional() @IsIn(['all', ...coverageStatuses]) status?: string;
  @IsOptional() @IsIn(['newest', 'oldest']) sort?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1900) @Max(9999) year?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) limit?: number;
}
