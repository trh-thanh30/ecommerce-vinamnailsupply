import { ApiPropertyOptional, OmitType, PartialType } from '@nestjs/swagger';
import { Transform } from 'class-transformer';
import { IsArray, IsOptional, IsString } from 'class-validator';
import { CreateProductDto } from './create-product.dto';

/**
 * UpdateProductDto — only updates product-level fields.
 * Variant management is handled via /products/:id/variants endpoints.
 */
export class UpdateProductDto extends PartialType(
  OmitType(CreateProductDto, ['tags', 'variants'] as const),
) {
  @ApiPropertyOptional({
    description: 'Tags (array of strings or comma-separated)',
    type: [String],
  })
  @IsOptional()
  @Transform(({ value }: { value: unknown }) => {
    if (typeof value === 'string') {
      return value
        .split(',')
        .map((v) => v.trim())
        .filter(Boolean);
    }
    return Array.isArray(value) ? (value as string[]) : [];
  })
  @IsArray()
  @IsString({ each: true })
  tags?: string[];
}
