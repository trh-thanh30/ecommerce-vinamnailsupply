import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  IsUrl,
  Min,
} from 'class-validator';

export class CreateCategoryDto {
  @ApiProperty({ description: 'Category name', example: 'T-Shirts' })
  @IsString()
  @IsNotEmpty({ message: 'Category name cannot be empty' })
  name: string;

  @ApiPropertyOptional({ description: 'Category description' })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({ description: 'Category thumbnail URL' })
  @IsString()
  @IsOptional()
  image_url?: string | null;

  @ApiPropertyOptional({
    description: 'Category page banner URL',
    nullable: true,
  })
  @IsUrl({
    protocols: ['http', 'https'],
    require_protocol: true,
    require_tld: false,
  })
  @IsOptional()
  banner_url?: string | null;

  @ApiPropertyOptional({ description: 'Parent category ID', example: null })
  @IsUUID('4', { message: 'Invalid parent category ID' })
  @IsOptional()
  parent_id?: string;

  @ApiPropertyOptional({
    description: 'Child category IDs',
    type: [String],
    example: [],
  })
  @IsUUID('4', { each: true, message: 'Invalid child category ID' })
  @IsArray()
  @IsOptional()
  child_ids?: string[];

  @ApiPropertyOptional({ description: 'Display order', default: 0 })
  @IsInt()
  @Min(0)
  @IsOptional()
  sort_order?: number;

  @ApiPropertyOptional({ description: 'Active status', default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}
