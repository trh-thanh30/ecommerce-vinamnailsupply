import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateProductVariantDto {
  @ApiProperty({ description: 'Product ID', example: 'uuid' })
  @IsUUID('4', { message: 'Invalid product ID' })
  @IsNotEmpty({ message: 'Product ID is required' })
  product_id: string;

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

  @ApiProperty({ description: 'Price', example: 120000 })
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
    description: 'Variant options (e.g. [{name: "Color", value: "Red"}])',
    example: [{ name: 'Color', value: 'Red' }],
  })
  @IsOptional()
  options?: { name: string; value: string }[];

  @ApiPropertyOptional({ description: 'Image URL for this variant' })
  @IsString()
  @IsOptional()
  image_url?: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;

  @ApiPropertyOptional({ description: 'Initial quantity', default: 0 })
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
    default: true,
  })
  @IsBoolean()
  @IsOptional()
  is_tracking?: boolean;
}
