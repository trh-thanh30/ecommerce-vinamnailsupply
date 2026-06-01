import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { product_status } from '@prisma/client';
import {
  Transform,
  Type,
  plainToInstance,
  type TransformFnParams,
} from 'class-transformer';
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
  ValidateIf,
  ValidateNested,
} from 'class-validator';
import { InlineCreateVariantDto } from './inline-create-variant.dto';

function toOptionalBoolean({ value, obj, key }: TransformFnParams) {
  const raw =
    obj && typeof obj === 'object'
      ? (obj as Record<string, unknown>)[key]
      : value;

  if (raw === undefined || raw === null || raw === '') return undefined;
  if (typeof raw === 'boolean') return raw;
  if (typeof raw === 'string') {
    const normalized = raw.trim().toLowerCase();
    if (normalized === 'true' || normalized === '1') return true;
    if (normalized === 'false' || normalized === '0') return false;
  }
  if (typeof raw === 'number') {
    if (raw === 1) return true;
    if (raw === 0) return false;
  }

  return raw;
}

export class CreateProductDto {
  @ApiProperty({ description: 'Category ID', example: 'uuid' })
  @IsUUID('4', { message: 'Invalid category ID' })
  @IsNotEmpty({ message: 'Category ID is required' })
  category_id: string;

  @ApiProperty({ description: 'Tax category ID', example: 'uuid' })
  @IsUUID('4', { message: 'Invalid tax category ID' })
  @IsNotEmpty({ message: 'Tax category is required' })
  tax_category_id: string;

  @ApiPropertyOptional({ description: 'Brand ID', example: 'uuid' })
  @Transform(({ value }) => (value === '' ? null : value))
  @IsOptional()
  brand_id?: string | null;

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

  @ApiPropertyOptional({
    description: 'Additional image URLs or files',
    type: [String],
  })
  @IsOptional()
  images?: string[] | any[];

  @ApiPropertyOptional({ description: 'Weight in kg' })
  @IsNumber()
  @ValidateIf((o: CreateProductDto) => o.is_physical !== false)
  @IsOptional()
  @Type(() => Number)
  weight?: number;

  @ApiPropertyOptional({ description: 'Is physical product', default: true })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_physical?: boolean;

  @ApiPropertyOptional({ description: 'Package length in cm' })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  length?: number;

  @ApiPropertyOptional({ description: 'Package width in cm' })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  width?: number;

  @ApiPropertyOptional({ description: 'Package height in cm' })
  @IsNumber()
  @IsOptional()
  @Type(() => Number)
  height?: number;

  @ApiPropertyOptional({
    description: 'Parcel type: LETTER | LARGE_LETTER | SMALL_PARCEL',
    example: 'SMALL_PARCEL',
  })
  @IsString()
  @ValidateIf((o: CreateProductDto) => o.is_physical !== false)
  @IsOptional()
  parcel_type?: string;

  @ApiPropertyOptional({ description: 'Is liquid product', default: false })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_liquid?: boolean;

  @ApiPropertyOptional({
    description:
      'Is big size product that requires weight/dimensions based shipping',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_big_size?: boolean;

  @ApiPropertyOptional({ description: 'Is flammable product', default: false })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_flammable?: boolean;

  @ApiPropertyOptional({
    description: 'Product is excluded from order value free shipping',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  no_free_shipping?: boolean;

  @ApiPropertyOptional({
    description: 'Tags (array of strings or comma-separated)',
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown => {
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
    return Array.isArray(value) ? value : [];
  })
  @IsArray()
  @IsString({ each: true })
  tags?: string[];

  @ApiPropertyOptional({ enum: product_status, default: product_status.ACTIVE })
  @IsEnum(product_status)
  @IsOptional()
  status?: product_status;

  @ApiPropertyOptional({ description: 'Is featured product', default: false })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_featured?: boolean;

  @ApiPropertyOptional({
    description: 'Track inventory limits',
    default: false,
  })
  @IsBoolean()
  @IsOptional()
  @Transform(toOptionalBoolean)
  is_tracking?: boolean;

  @ApiPropertyOptional({
    description:
      'Minimum quantity for low-stock alert (required when is_tracking=true)',
    example: 5,
  })
  @ValidateIf((o: CreateProductDto) => o.is_tracking === true)
  @IsNumber(
    {},
    { message: 'Low stock threshold is required when tracking is enabled' },
  )
  @Min(0, { message: 'Low stock threshold must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  min_quantity?: number;

  @ApiPropertyOptional({
    description: 'Initial stock quantity (required when is_tracking=true)',
    example: 0,
  })
  @ValidateIf((o: CreateProductDto) => o.is_tracking === true)
  @IsNumber(
    {},
    { message: 'Stock quantity is required when tracking is enabled' },
  )
  @Min(0, { message: 'Stock quantity must be at least 0' })
  @IsOptional()
  @Type(() => Number)
  quantity?: number;

  @ApiPropertyOptional({
    description: 'Variants to create atomically with the product',
    type: [InlineCreateVariantDto],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }): unknown => {
    let parsedValue = value;
    if (typeof value === 'string') {
      try {
        parsedValue = JSON.parse(value);
      } catch {
        return [];
      }
    }
    if (Array.isArray(parsedValue)) {
      // Must return instances so validationpipe/class-validator knows their types
      return plainToInstance(InlineCreateVariantDto, parsedValue);
    }
    return [];
  })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => InlineCreateVariantDto)
  variants?: InlineCreateVariantDto[];
}
