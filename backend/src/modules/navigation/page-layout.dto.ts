import { IsIn, IsObject, IsOptional, IsString, MaxLength } from 'class-validator';

export class PageLayoutUpsertDto {
  @IsObject()
  layout!: Record<string, unknown>;
}

export class PageFormSubmissionDto {
  @IsObject()
  answers!: Record<string, unknown>;
}

export class PageFormSubmissionUpdateDto {
  @IsOptional()
  @IsIn(['NEW', 'REVIEWED', 'RESOLVED', 'SPAM'])
  status?: string;

  @IsOptional()
  @IsString()
  @MaxLength(2000)
  adminNote?: string | null;
}
