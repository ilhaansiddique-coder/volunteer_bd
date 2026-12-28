import { Type } from 'class-transformer';
import { IsBoolean, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export const feedbackCategories = ['COMPLAINT', 'SUGGESTION', 'FEEDBACK', 'OTHER'] as const;
export const feedbackStatuses = ['PENDING', 'IN_REVIEW', 'RESOLVED', 'CLOSED'] as const;
export type FeedbackCategory = typeof feedbackCategories[number];
export type FeedbackStatus = typeof feedbackStatuses[number];

export class FeedbackCreateDto {
  @IsString() @MinLength(2) @MaxLength(150) name!: string;
  @IsString() @MinLength(5) @MaxLength(254) contact!: string;
  @IsIn(feedbackCategories) category!: FeedbackCategory;
  @IsString() @MinLength(3) @MaxLength(200) subject!: string;
  @IsString() @MinLength(10) @MaxLength(10000) details!: string;
  @IsOptional() @IsString() @MaxLength(250) attachmentName?: string;
  @IsOptional() @IsString() @MaxLength(40) attachmentType?: string;
  @IsOptional() @IsString() attachmentData?: string;
}

export class FeedbackUpdateDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(150) name?: string;
  @IsOptional() @IsString() @MinLength(5) @MaxLength(254) contact?: string;
  @IsOptional() @IsIn(feedbackCategories) category?: FeedbackCategory;
  @IsOptional() @IsString() @MinLength(3) @MaxLength(200) subject?: string;
  @IsOptional() @IsString() @MinLength(10) @MaxLength(10000) details?: string;
  @IsOptional() @IsIn(feedbackStatuses) status?: FeedbackStatus;
  @IsOptional() @IsString() @MaxLength(10000) response?: string;
  @IsOptional() @IsBoolean() responsePublic?: boolean;
  @IsOptional() @IsBoolean() publishSummary?: boolean;
  @IsOptional() @IsString() @MaxLength(200) publicSubject?: string;
  @IsOptional() @IsString() @MaxLength(10000) internalNotes?: string;
  @IsOptional() @IsString() @MaxLength(250) attachmentName?: string;
  @IsOptional() @IsString() @MaxLength(40) attachmentType?: string;
  @IsOptional() @IsString() attachmentData?: string;
  @IsOptional() @IsBoolean() removeAttachment?: boolean;
}

export class FeedbackQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsIn(['all', ...feedbackCategories]) category?: string;
  @IsOptional() @IsIn(['all', ...feedbackStatuses]) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}
