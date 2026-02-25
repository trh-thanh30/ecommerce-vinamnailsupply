import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { product_status } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsArray,
  IsBoolean,
  IsEnum,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class CreateProductDto {
  @ApiProperty({ description: 'Category ID', example: 'uuid' })
  @IsUUID('4', { message: 'Invalid category ID' })
  @IsNotEmpty({ message: 'Category ID is required' })
  category_id: string;

  @ApiProperty({ description: 'Product name', example: 'Product A' })
  @IsString()
  @IsNotEmpty({ message: 'Product name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'Product slug' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({ description: 'HTML description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Short description' })
  @IsString()
  @IsOptional()
  short_desc?: string;

  @ApiPropertyOptional({ description: 'SKU' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiPropertyOptional({ description: 'Barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({ description: 'Base price', example: 100000 })
  @IsNumber()
  @Min(0, { message: 'Base price must be at least 0' })
  @Type(() => Number)
  base_price: number;

  @ApiPropertyOptional({ description: 'Sale price' })
  @IsNumber()
  @Min(0, { message: 'Sale price must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  sale_price?: number;

  @ApiPropertyOptional({ description: 'Cost price' })
  @IsNumber()
  @Min(0, { message: 'Cost price must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  cost_price?: number;

  @ApiPropertyOptional({ description: 'Thumbnail URL' })
  @IsString()
  @IsOptional()
  thumbnail_url?: string;

  @ApiPropertyOptional({ description: 'Additional image URLs', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  images?: string[];

  @ApiPropertyOptional({ description: 'Weight in kg' })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  weight?: number;

  @ApiPropertyOptional({ description: 'Tags', type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  tags?: string[];

  @ApiPropertyOptional({ enum: product_status, default: product_status.ACTIVE })
  @IsEnum(product_status)
  @IsOptional()
  status?: product_status;

  @ApiPropertyOptional({ description: 'Is featured product', default: false })
  @IsBoolean()
  @IsOptional()
  is_featured?: boolean;
}
