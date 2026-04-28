import { BadRequestException } from '@nestjs/common';

export function validateVariantPrices(
  price: number,
  wholesalePrice?: number,
  costPrice?: number,
) {
  if (price < 0) {
    throw new BadRequestException('Variant price must be at least 0');
  }

  if (
    wholesalePrice !== undefined &&
    wholesalePrice !== null &&
    wholesalePrice >= price
  ) {
    throw new BadRequestException(
      'Variant wholesale price must be lower than variant price',
    );
  }

  if (costPrice !== undefined && costPrice !== null && costPrice > price) {
    throw new BadRequestException(
      'Variant cost price cannot be higher than variant price',
    );
  }
}

export function mapVariantOptions(
  options?: Array<{ name: string; value: string }>,
) {
  const attributes: Record<string, string> = {};
  if (!options?.length) return attributes;

  for (const opt of options) {
    if (opt.name && opt.value) {
      attributes[opt.name] = opt.value;
    }
  }

  return attributes;
}
