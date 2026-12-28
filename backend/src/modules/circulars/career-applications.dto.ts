import { Type } from 'class-transformer';
import { Equals, IsEmail, IsIn, IsInt, IsOptional, IsString, Max, MaxLength, Min, MinLength } from 'class-validator';

export class CareerApplicationCreateDto {
  @IsString() @MinLength(2) @MaxLength(150) fullName!: string;
  @IsEmail() @MaxLength(254) email!: string;
  @IsString() @MinLength(5) @MaxLength(40) phone!: string;
  @IsString() @MinLength(2) @MaxLength(500) education!: string;
  @IsOptional() @IsString() @MaxLength(4000) experience?: string;
  @IsOptional() @IsString() @MaxLength(4000) coverLetter?: string;
  @IsString() @MaxLength(250) cvName!: string;
  @IsString() cvData!: string;
  @Equals(true) consent!: boolean;
}

export class CareerApplicationQueryDto {
  @IsOptional() @IsString() @MaxLength(200) search?: string;
  @IsOptional() @IsString() @MaxLength(100) circularId?: string;
  @IsOptional() @IsIn(['all', 'SUBMITTED', 'SHORTLISTED', 'REJECTED', 'SELECTED']) status?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page?: number;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(50) pageSize?: number;
}

export class CareerApplicationStatusDto {
  @IsIn(['SUBMITTED', 'SHORTLISTED', 'REJECTED', 'SELECTED'])
  status!: 'SUBMITTED' | 'SHORTLISTED' | 'REJECTED' | 'SELECTED';
}
