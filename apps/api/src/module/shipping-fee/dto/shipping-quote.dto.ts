import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  Min,
  ValidateNested,
} from 'class-validator';

class ShippingQuoteProductDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_physical?: boolean;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  weight?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  length?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  width?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  height?: number;

  @ApiPropertyOptional({ example: 'SMALL_PARCEL' })
  @IsString()
  @IsOptional()
  parcel_type?: string;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  is_liquid?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  is_big_size?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  is_flammable?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  no_free_shipping?: boolean;

  @ApiPropertyOptional()
  @IsOptional()
  tax_category?: any;
}

class ShippingQuoteVariantDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  id: string;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  weight?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  length?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  width?: number;

  @ApiPropertyOptional()
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  height?: number;
}

class ShippingQuoteCartItemDto {
  @ApiProperty({ example: 1 })
  @IsNumber()
  @Min(1)
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_selected?: boolean;

  @ApiProperty({ type: ShippingQuoteProductDto })
  @ValidateNested()
  @Type(() => ShippingQuoteProductDto)
  product: ShippingQuoteProductDto;

  @ApiPropertyOptional({ type: ShippingQuoteVariantDto })
  @ValidateNested()
  @IsOptional()
  @Type(() => ShippingQuoteVariantDto)
  variant?: ShippingQuoteVariantDto;
}

export class GetShippingQuoteDto {
  @ApiProperty({ example: 'SW1A 1AA' })
  @IsString()
  @IsNotEmpty()
  postcode: string;

  @ApiPropertyOptional({ minimum: 0 })
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  @IsOptional()
  subtotal?: number;

  @ApiProperty({ type: [ShippingQuoteCartItemDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => ShippingQuoteCartItemDto)
  cartItems: ShippingQuoteCartItemDto[];
}
