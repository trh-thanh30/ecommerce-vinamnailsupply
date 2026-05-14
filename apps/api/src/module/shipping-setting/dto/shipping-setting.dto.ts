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

  @ApiPropertyOptional({ minimum: 0, default: 50 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  free_shipping_min_order_value?: number;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  is_default?: boolean;
}

export class UpdateShippingSettingDto extends PartialType(
  CreateShippingSettingDto,
) {}
