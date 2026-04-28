import { ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';

class VariantOptionDto {
  @IsString()
  @IsNotEmpty()
  name: string;

  @IsString()
  @IsNotEmpty()
  value: string;
}

/**
 * Used when updating variants inline within PATCH /products/:id.
 *
 * Diffing logic:
 *  - `id` present   → update existing variant
 *  - `id` absent    → create new variant
 *  - variant in DB but not in payload → soft-deleted by the service
 */
export class InlineUpdateVariantDto {
  @ApiPropertyOptional({
    description:
      'Existing variant ID. Present → update. Absent → create new variant.',
    example: 'uuid',
  })
  @IsUUID('4')
  @IsOptional()
  id?: string;

  @ApiPropertyOptional({ description: 'Variant name', example: 'Red - L' })
  @IsString()
  @IsNotEmpty({ message: 'Variant name is required' })
  @IsOptional()
  name?: string;

  @ApiPropertyOptional({ description: 'SKU — auto-generated if not provided' })
  @IsString()
  @IsOptional()
  sku?: string;

  @ApiPropertyOptional({ description: 'Barcode' })
  @IsString()
  @IsOptional()
  barcode?: string;

  @ApiPropertyOptional({ description: 'Variant price', example: 120000 })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  price?: number;

  @ApiPropertyOptional({ description: 'Wholesale price' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  wholesale_price?: number;

  @ApiPropertyOptional({ description: 'Cost price' })
  @IsNumber()
  @Min(0)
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

  // ── Inventory fields ──────────────────────────────────────────────────────

  @ApiPropertyOptional({ description: 'Stock quantity' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  quantity?: number;

  @ApiPropertyOptional({ description: 'Min quantity for low stock alert' })
  @IsNumber()
  @Min(0)
  @IsOptional()
  @Type(() => Number)
  min_quantity?: number;

  @ApiPropertyOptional({ description: 'Whether to track inventory' })
  @IsBoolean()
  @IsOptional()
  is_tracking?: boolean;
}
