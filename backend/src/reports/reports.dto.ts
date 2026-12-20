import { Gender, ReportStatus, ReportType } from "@prisma/client";
import { Type } from "class-transformer";
import {
  IsBoolean,
  IsDateString,
  IsEnum,
  IsInt,
  IsIn,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
  MinLength,
} from "class-validator";

export class ReportInputDto {
  @IsEnum(ReportType)
  reportType!: ReportType;

  @IsString()
  @MinLength(2)
  @MaxLength(160)
  personName!: string;

  @IsOptional()
  @Type(() => Number)
  @IsInt()
  @Min(0)
  @Max(120)
  age?: number | null;

  @IsEnum(Gender)
  gender!: Gender;

  @IsString()
  @MaxLength(1000)
  clothing!: string;

  @IsString()
  @MaxLength(1000)
  distinguishingMarks!: string;

  @IsString()
  @MaxLength(1000)
  healthCondition!: string;

  @IsDateString()
  incidentDate!: string;

  @IsString()
  @MinLength(2)
  governorate!: string;

  @IsString()
  @MinLength(2)
  @MaxLength(500)
  address!: string;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-90)
  @Max(90)
  latitude?: number | null;

  @IsOptional()
  @Type(() => Number)
  @IsNumber()
  @Min(-180)
  @Max(180)
  longitude?: number | null;

  @IsString()
  @MinLength(2)
  contactName!: string;

  @IsString()
  @MinLength(12)
  @MaxLength(16)
  contactPhone!: string;

  @IsOptional()
  @IsString()
  @MaxLength(16)
  secondaryPhone?: string | null;

  @IsOptional()
  @IsBoolean()
  isStillWithReporter?: boolean | null;

  @IsOptional()
  @IsString()
  @MaxLength(160)
  transferredTo?: string | null;

  @IsOptional()
  @IsDateString()
  transferredAt?: string | null;
}

export class ReportUpdateDto {
  @IsOptional() @IsString() @MinLength(2) @MaxLength(160) personName?: string;
  @IsOptional() @Type(() => Number) @IsInt() @Min(0) @Max(120) age?: number | null;
  @IsOptional() @IsEnum(Gender) gender?: Gender;
  @IsOptional() @IsString() @MaxLength(1000) clothing?: string;
  @IsOptional() @IsString() @MaxLength(1000) distinguishingMarks?: string;
  @IsOptional() @IsString() @MaxLength(1000) healthCondition?: string;
  @IsOptional() @IsDateString() incidentDate?: string;
  @IsOptional() @IsString() governorate?: string;
  @IsOptional() @IsString() @MaxLength(500) address?: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90) latitude?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180) longitude?: number | null;
  @IsOptional() @IsString() contactName?: string;
  @IsOptional() @IsString() @MinLength(12) @MaxLength(16) contactPhone?: string;
  @IsOptional() @IsString() @MaxLength(16) secondaryPhone?: string | null;
  @IsOptional() @IsBoolean() isStillWithReporter?: boolean | null;
  @IsOptional() @IsString() @MaxLength(160) transferredTo?: string | null;
  @IsOptional() @IsDateString() transferredAt?: string | null;
}

export class ReportListQueryDto {
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
  @IsOptional() @IsString() @MaxLength(120) search?: string;
  @IsOptional() @IsEnum(ReportType) type?: ReportType;
  @IsOptional() @IsEnum(ReportStatus) status?: ReportStatus;
  @IsOptional() @IsString() governorate?: string;
  @IsOptional() @IsEnum(Gender) gender?: Gender;
  @IsOptional() @Type(() => Boolean) @IsBoolean() urgent?: boolean;
  @IsOptional() @IsIn(["CHILD", "ADULT", "SENIOR"]) ageBand?: "CHILD" | "ADULT" | "SENIOR";
}

export class StatusChangeDto {
  @IsEnum(ReportStatus)
  status!: ReportStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  note?: string | null;

  @IsOptional()
  @IsString()
  @MaxLength(500)
  closureReason?: string | null;
}

export class UrgencyDto {
  @IsBoolean()
  isUrgent!: boolean;
}

export class SightingInputDto {
  @IsString() @MinLength(2) @MaxLength(500) address!: string;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-90) @Max(90) latitude?: number | null;
  @IsOptional() @Type(() => Number) @IsNumber() @Min(-180) @Max(180) longitude?: number | null;
  @IsDateString() seenAt!: string;
  @IsOptional() @IsString() @MaxLength(1000) note?: string | null;
}

export class PhotoInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(400)
  fileUrl!: string;

  @IsString()
  @IsEnum(["image/jpeg", "image/png", "image/webp"])
  mimeType!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  sizeBytes!: number;

  @IsBoolean()
  isPrimary!: boolean;
}

export class MessageInputDto {
  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  content!: string;
}
