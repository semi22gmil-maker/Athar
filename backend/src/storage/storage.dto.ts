import { IsEnum, IsInt, IsString, MaxLength, Min, MinLength } from "class-validator";
import { Type } from "class-transformer";

export class UploadUrlDto {
  @IsString()
  @MinLength(1)
  @MaxLength(160)
  name!: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  size!: number;

  @IsString()
  @IsEnum(["image/jpeg", "image/png", "image/webp"])
  contentType!: string;
}
