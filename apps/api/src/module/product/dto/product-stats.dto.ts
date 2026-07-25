import { ApiProperty } from '@nestjs/swagger';
import { ProductStats } from '@repo/shared/core';

export class ProductStatsDto implements ProductStats {
  @ApiProperty({ description: 'Number of views' })
  view_count: number;

  @ApiProperty({ description: 'Number of items sold' })
  sold_count: number;

  @ApiProperty({ description: 'Total revenue from this product' })
  total_revenue: number;

  @ApiProperty({ description: 'Current stock level (sum of all variants)' })
  stock_level: number;

  @ApiProperty({ description: 'Average rating' })
  avg_rating: number;

  @ApiProperty({ description: 'Total number of reviews' })
  total_reviews: number;
}
