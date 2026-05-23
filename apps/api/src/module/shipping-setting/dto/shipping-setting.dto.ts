import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  MaxLength,
  Min,
} from 'class-validator';

export class CreateShippingSettingDto {
  @ApiProperty({ example: 'Default free shipping' })
  @IsString()
  @IsNotEmpty()
  @MaxLength(120)
  name: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  free_shipping_enabled?: boolean;

  @ApiPropertyOptional({ minimum: 0, default: 150 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  free_shipping_min_order_value?: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  regular_shipping_enabled?: boolean;

  @ApiPropertyOptional({ minimum: 0, default: 8 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  regular_shipping_fee?: number;

  @ApiPropertyOptional({ minimum: 0, default: 150 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  regular_free_shipping_min_order_value?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  combine_regular_fee_with_measured?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  liquid_shipping_enabled?: boolean;

  @ApiPropertyOptional({ minimum: 0, default: 8 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  liquid_shipping_fee_per_package?: number;

  @ApiPropertyOptional({ minimum: 1, default: 4 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  @IsOptional()
  liquid_units_per_package?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  is_default?: boolean;
}

export class UpdateShippingSettingDto extends PartialType(
  CreateShippingSettingDto,
) {}
