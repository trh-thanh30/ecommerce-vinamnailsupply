import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
} from 'class-validator';
import type {
  ProductImportColumnMapping,
  ProductImportProductDraft,
  ProductImportVariantDraft,
  ProductImportMode,
} from '../types/product-import.types';

export class UpdateProductImportMappingDto {
  @ApiProperty({ description: 'Column mapping from uploaded headers' })
  @IsObject()
  mapping: ProductImportColumnMapping;
}

export class UpdateProductImportItemDto {
  @ApiPropertyOptional({ description: 'Whether this draft item is selected' })
  @IsBoolean()
  @IsOptional()
  selected?: boolean;

  @ApiPropertyOptional({ description: 'Draft product fields to update' })
  @IsObject()
  @IsOptional()
  product?: Partial<ProductImportProductDraft>;

  @ApiPropertyOptional({ description: 'Draft variants to replace' })
  @IsArray()
  @IsOptional()
  variants?: ProductImportVariantDraft[];
}

export class UpdateProductImportSelectionDto {
  @ApiProperty({ description: 'Whether matching draft items are selected' })
  @IsBoolean()
  selected: boolean;

  @ApiPropertyOptional({
    type: [String],
    description:
      'Draft item keys to update. Omit to update every non-error item.',
  })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  item_keys?: string[];
}

export class UpdateProductImportCategoryMappingDto {
  @ApiProperty({
    description: 'Original category path from the imported file',
  })
  @IsString()
  source_path: string;

  @ApiProperty({
    description: 'Existing category ID applied to matching items',
  })
  @IsUUID('4')
  category_id: string;
}

export class CommitProductImportDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  selected_item_keys: string[];

  @ApiPropertyOptional({
    enum: ['create_only', 'upsert', 'skip_existing'],
    default: 'create_only',
  })
  @IsIn(['create_only', 'upsert', 'skip_existing'])
  @IsOptional()
  mode?: ProductImportMode;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  create_missing_brand?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  create_missing_category?: boolean;

  @ApiPropertyOptional({
    default: false,
    description:
      'Archive catalog products that are not present in this import after a successful commit',
  })
  @IsBoolean()
  @IsOptional()
  replace_catalog?: boolean;

  @ApiPropertyOptional({
    description: 'Default tax category ID for imported products',
  })
  @IsUUID('4')
  @IsOptional()
  default_tax_category_id?: string;
}
