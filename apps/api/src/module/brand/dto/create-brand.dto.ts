import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { brand_status } from '@prisma/client';
import {
  IsEnum,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUrl,
} from 'class-validator';

export class CreateBrandDto {
  @ApiProperty({ description: 'Brand name', example: 'Nike' })
  @IsString()
  @IsNotEmpty({ message: 'Brand name is required' })
  name: string;

  @ApiPropertyOptional({ description: 'Slug for URL', example: 'nike' })
  @IsString()
  @IsOptional()
  slug?: string;

  @ApiPropertyOptional({
    description: 'Brand description',
    example: 'Just Do It',
  })
  @IsString()
  @IsOptional()
  description?: string;

  @ApiPropertyOptional({
    description: 'Logo URL',
    example: 'https://example.com/logo.png',
  })
  @IsUrl({}, { message: 'Invalid logo URL' })
  @IsOptional()
  logo_url?: string;

  @ApiPropertyOptional({ enum: brand_status, default: brand_status.ACTIVE })
  @IsEnum(brand_status)
  @IsOptional()
  status?: brand_status;
}
