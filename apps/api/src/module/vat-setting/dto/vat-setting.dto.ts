import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Max,
  MaxLength,
  Min,
} from 'class-validator';

export class VatSettingDto {
  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  vat_enabled?: boolean;

  @ApiPropertyOptional({ minimum: 0, maximum: 100 })
  @Type(() => Number)
  @IsNumber()
  @Min(0)
  @Max(100)
  @IsOptional()
  vat_rate?: number;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  vat_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(80)
  @IsOptional()
  vat_included_label?: string;
}
