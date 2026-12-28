import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { IsDateString, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export const approvalTypes = ['CERTIFICATE', 'CREST'] as const;
export const approvalStatuses = ['DRAFT', 'PUBLISHED'] as const;
export const approvalFileMimes = ['application/pdf', 'image/jpeg', 'image/png', 'image/webp'] as const;

export class ApprovalDto {
  @IsString() @MinLength(2) @MaxLength(300) titleEn!: string;
  @IsString() @MinLength(2) @MaxLength(300) titleBn!: string;
  @IsIn(approvalTypes) type!: string;
  @IsOptional() @IsString() @MaxLength(300) issuingAuthorityEn?: string;
  @IsOptional() @IsString() @MaxLength(300) issuingAuthorityBn?: string;
  @IsOptional() @IsDateString() issueDate?: string;
  @IsIn(approvalStatuses) status!: string;
  @IsString() @MaxLength(300) fileName!: string;
  @IsIn([...approvalFileMimes]) fileType!: string;
  @IsString() fileData!: string;
}
export class ApprovalUpdateDto extends PartialType(ApprovalDto) {}
export class ApprovalQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsIn(['all', ...approvalTypes]) type?: string;
  @IsOptional() @IsIn(['all', ...approvalStatuses]) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}
