import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsIn,
  IsObject,
  IsOptional,
  IsString,
} from 'class-validator';
import type { CategoryImportColumnMapping, CategoryImportMode } from '../types';

export class UpdateCategoryImportMappingDto {
  @ApiProperty({ type: Object })
  @IsObject()
  mapping: CategoryImportColumnMapping;
}

export class UpdateCategoryImportSelectionDto {
  @ApiProperty({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  selected_item_keys: string[];
}

export class CommitCategoryImportDto {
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
  mode?: CategoryImportMode;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  create_missing_parents?: boolean;
}
