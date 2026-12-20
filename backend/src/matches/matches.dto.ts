import { MatchStatus } from "@prisma/client";
import {
  IsEnum,
  IsOptional,
  IsString,
  MaxLength,
} from "class-validator";
import { Type } from "class-transformer";
import { IsInt, Max, Min } from "class-validator";

export class MatchListQueryDto {
  @IsOptional() @IsEnum(MatchStatus) status?: MatchStatus;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) page = 1;
  @IsOptional() @Type(() => Number) @IsInt() @Min(1) @Max(100) pageSize = 20;
}

export class MatchDecisionDto {
  @IsEnum([MatchStatus.CONFIRMED, MatchStatus.DISMISSED])
  status!: MatchStatus;

  @IsOptional()
  @IsString()
  @MaxLength(1000)
  reviewNote?: string | null;
}
