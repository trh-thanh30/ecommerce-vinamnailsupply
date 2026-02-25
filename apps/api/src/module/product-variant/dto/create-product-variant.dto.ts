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

  @ApiProperty({ description: 'SKU', example: 'PRD-RED-L' })
  @IsString()
  @IsNotEmpty({ message: 'SKU is required' })
  sku: string;

  @ApiPropertyOptional({ description: 'Barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiProperty({ description: 'Price', example: 120000 })
  @IsNumber()
  @Min(0, { message: 'Price must be at least 0' })
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ description: 'Cost price' })
  @IsNumber()
  @Min(0, { message: 'Cost price must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  cost_price?: number;

  @ApiProperty({
    description: 'Attributes JSON',
    example: { color: 'Red', size: 'L' },
  })
  @IsNotEmpty({ message: 'Attributes are required' })
  attributes: any;

  @ApiPropertyOptional({ description: 'Image URL for this variant' })
  @IsString()
  @IsOptional()
  image_url?: string;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
