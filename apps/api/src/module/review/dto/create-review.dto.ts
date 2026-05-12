import {
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  MinLength,
  IsArray,
} from 'class-validator';
import { Transform, Type } from 'class-transformer';

function parseReviewImageValues(value: unknown): string[] | undefined {
  const parseStringValue = (input: string) => {
    const trimmed = input.trim();

    if (!trimmed) {
      return [];
    }

    try {
      const parsed = JSON.parse(trimmed) as unknown;
      if (Array.isArray(parsed)) {
        return parsed.map((item) => String(item).trim()).filter(Boolean);
      }
    } catch {
      return trimmed
        .split(',')
        .map((item) => item.trim())
        .filter(Boolean);
    }

    return [trimmed];
  };

  if (value === undefined || value === null || value === '') {
    return undefined;
  }

  if (Array.isArray(value)) {
    const normalized = value.flatMap((item) =>
      typeof item === 'string' ? parseStringValue(item) : [],
    );
    return normalized.length ? [...new Set(normalized)] : undefined;
  }

  if (typeof value === 'string') {
    const normalized = parseStringValue(value);
    return normalized.length ? [...new Set(normalized)] : undefined;
  }

  return undefined;
}

export class CreateReviewDto {
  @IsUUID()
  @IsNotEmpty()
  product_id: string;

  @IsUUID()
  @IsNotEmpty()
  order_item_id: string;

  @Type(() => Number)
  @IsInt()
  @Min(1)
  @Max(5)
  @IsNotEmpty()
  rating: number;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(3)
  @MaxLength(120)
  title?: string;

  @IsOptional()
  @Transform(({ value }: { value: unknown }) =>
    typeof value === 'string' ? value.trim() : value,
  )
  @IsString()
  @MinLength(10)
  @MaxLength(1000)
  content?: string;

  @Transform(({ value }: { value: unknown }) => parseReviewImageValues(value))
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  images?: string[];
}
