import {
  IsBoolean,
  IsInt,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
  Min,
  ValidateIf,
} from 'class-validator';

export class NavigationMenuUpsertDto {
  @IsString()
  @MaxLength(120)
  labelEn!: string;

  @IsOptional()
  @IsString()
  @MaxLength(120)
  labelBn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  descriptionEn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(240)
  descriptionBn?: string | null;

  @ValidateIf((_object, value) => value !== undefined && value !== null && value !== '')
  @IsString()
  @MaxLength(120)
  @Matches(/^[a-z0-9]+(?:-[a-z0-9]+)*$/)
  slug?: string;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  @Matches(/^\/(?!\/)/)
  href?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100)
  parentId?: string | null;

  @IsOptional()
  @IsInt()
  @Min(0)
  order?: number;

  @IsOptional()
  @IsBoolean()
  enabled?: boolean;

  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  bodyEn?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(100_000)
  bodyBn?: string | null;
}
