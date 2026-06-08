import { Type } from 'class-transformer';
import {
  IsInt,
  IsNotEmpty,
  IsNumber,
  IsObject,
  IsOptional,
  IsString,
  IsUUID,
  Min,
} from 'class-validator';

export class ManualOrderItemDto {
  @IsOptional()
  @IsUUID()
  product_id?: string | null;

  @IsOptional()
  @IsUUID()
  variant_id?: string | null;

  @IsString()
  @IsNotEmpty()
  name: string;

  @IsOptional()
  @IsString()
  sku?: string | null;

  @IsOptional()
  @IsObject()
  attributes?: Record<string, unknown> | null;

  @IsOptional()
  @IsString()
  image_url?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  unit_price: number;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  quantity: number;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  total_price: number;

  @IsOptional()
  @IsUUID()
  tax_category_id?: string | null;

  @IsOptional()
  @IsString()
  tax_category_code?: string | null;

  @IsOptional()
  @IsString()
  tax_category_name?: string | null;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tax_rate = 0;

  @Type(() => Number)
  @IsNumber()
  @Min(0)
  tax_amount = 0;

  @IsOptional()
  @IsString()
  tax_label?: string;
}
