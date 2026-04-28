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

/**
 * Used when creating variants inline with a product (POST /products).
 * No `product_id` field — the product is being created in the same transaction.
 */

export class VariantOptionDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  value: string;
}

export class InlineCreateVariantDto {
  @ApiProperty({ description: 'Variant name', example: 'Red - L' })
  @IsString()
  @IsNotEmpty({ message: 'Variant name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'SKU — auto-generated if not provided' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiPropertyOptional({ description: 'Barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({ description: 'Variant price', example: 120000 })
  @IsNumber()
  @Min(0, { message: 'Price must be at least 0' })
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ description: 'Wholesale price' })
  @IsNumber()
  @Min(0, { message: 'Wholesale price must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  wholesale_price?: number;

  @ApiPropertyOptional({ description: 'Cost price' })
  @IsNumber()
  @Min(0, { message: 'Cost price must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  cost_price?: number;

  @ApiPropertyOptional({ description: 'Variant weight override in kg' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  weight?: number;

  @ApiPropertyOptional({ description: 'Variant package length override in cm' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  length?: number;

  @ApiPropertyOptional({ description: 'Variant package width override in cm' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  width?: number;

  @ApiPropertyOptional({ description: 'Variant package height override in cm' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  height?: number;

  @ApiPropertyOptional({
    description: 'Variant options e.g. [{name: "Color", value: "Red"}]',
    type: [VariantOptionDto],
  })
  @IsOptional()
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => VariantOptionDto)
  options?: VariantOptionDto[];

  @ApiPropertyOptional({ description: 'Image URL for this variant' })
  @IsString()
  @IsOptional()
  image_url?: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @ApiPropertyOptional({ description: 'Initial stock quantity', default: 0 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  quantity?: number;

  @ApiPropertyOptional({
    description: 'Min quantity for low stock alert',
    default: 5,
  })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  min_quantity?: number;

  @ApiPropertyOptional({
    description: 'Whether to track inventory',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  is_tracking?: boolean;
}
