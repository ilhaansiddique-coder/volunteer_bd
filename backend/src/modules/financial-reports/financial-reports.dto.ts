import { Type } from 'class-transformer';
import { PartialType } from '@nestjs/swagger';
import { IsBoolean, IsDateString, IsIn, IsInt, IsOptional, IsString, Matches, Max, MaxLength, Min, MinLength } from 'class-validator';

export const reportTypes = ['INCOME_EXPENDITURE', 'FINANCIAL_STATEMENT', 'AUDIT_REPORT'] as const;
export const reportStatuses = ['DRAFT', 'PUBLISHED'] as const;

export class FinancialReportDto {
  @IsString() @MinLength(2) @MaxLength(200) titleEn!: string;
  @IsString() @MinLength(2) @MaxLength(200) titleBn!: string;
  @IsString() @MinLength(3) @MaxLength(10000) descriptionEn!: string;
  @IsString() @MinLength(3) @MaxLength(10000) descriptionBn!: string;
  @IsDateString() publishedOn!: string;
  @IsString() @Matches(/^\d{4}(-\d{2}|-\d{4})?$/) fiscalYear!: string;
  @IsIn(reportTypes) reportType!: string;
  @IsIn(reportStatuses) status!: string;
  @IsString() @MaxLength(250) pdfName!: string;
  @IsIn(['application/pdf']) pdfType!: string;
  @IsString() pdfData!: string;
  @IsOptional() @IsString() coverType?: string;
  @IsOptional() @IsString() coverData?: string;
}
export class FinancialReportUpdateDto extends PartialType(FinancialReportDto) {
  @IsOptional() @IsBoolean() removeCover?: boolean;
}
export class FinancialReportQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsString() @MaxLength(10) year?: string;
  @IsOptional() @IsIn(['all', ...reportTypes]) reportType?: string;
  @IsOptional() @IsIn(['all', ...reportStatuses]) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}
