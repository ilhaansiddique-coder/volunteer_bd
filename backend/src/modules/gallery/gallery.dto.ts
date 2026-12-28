import { PartialType } from '@nestjs/swagger';
import { IsArray, IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, MaxLength, Min, MinLength } from 'class-validator';
import { Type } from 'class-transformer';

export class GalleryCategoryDto {
  @IsString() @MinLength(2) @MaxLength(100) nameEn!: string;
  @IsOptional() @IsString() @MaxLength(100) nameBn?: string;
}
export class GalleryCategoryUpdateDto extends PartialType(GalleryCategoryDto) {}
export class AlbumDto {
  @IsString() @MinLength(2) @MaxLength(200) titleEn!: string;
  @IsOptional() @IsString() @MaxLength(200) titleBn?: string;
  @IsOptional() @IsString() @MaxLength(10000) descriptionEn?: string;
  @IsOptional() @IsString() @MaxLength(10000) descriptionBn?: string;
  @IsOptional() @IsDateString() eventDate?: string | null;
  @IsOptional() @IsString() categoryId?: string | null;
  @IsOptional() @IsBoolean() featured?: boolean;
  @IsOptional() @IsIn(['DRAFT', 'PUBLISHED']) status?: string;
  @IsOptional() @IsInt() @Min(0) sortOrder?: number;
}
export class AlbumUpdateDto extends PartialType(AlbumDto) {}
export class PhotoUpdateDto {
  @IsOptional() @IsString() @MaxLength(255) caption?: string;
  @IsOptional() @IsBoolean() cover?: boolean;
  @IsOptional() @IsString() @MaxLength(2000) externalUrl?: string;
}
export class PhotoOrderDto {
  @IsArray() @IsString({ each: true }) ids!: string[];
}
export class AlbumQueryDto {
  @IsOptional() @IsString() category?: string;
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsIn(['date_desc', 'date_asc', 'order']) sort?: string;
  @IsOptional() @IsIn(['all', 'photo', 'video']) type?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) limit?: number;
}

export class ExternalVideoDto {
  @IsString() @MaxLength(2000) url!: string;
  @IsOptional() @IsString() @MaxLength(255) caption?: string;
}
export class VideoUploadDto {
  @IsString() mime!: string;
  @IsInt() @Min(1) size!: number;
}
export class CompleteVideoDto {
  @IsOptional() @IsString() @MaxLength(255) caption?: string;
  @IsOptional() @IsInt() @Min(1) durationSeconds?: number;
}
export class VideoListQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsString() albumId?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
}
