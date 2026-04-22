import { ApiProperty } from '@nestjs/swagger';
import {
  IsBoolean,
  IsNumber,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class CreateShippingFeeDto {
  @IsString()
  @ApiProperty({ example: 'Vietnam' })
  country: string;

  @IsString()
  @IsOptional()
  @ApiProperty({ example: 'HCM' })
  area?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 0 })
  min_distance?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 10 })
  max_distance?: number;

  @IsNumber()
  @Min(0)
  @ApiProperty({ example: 30000 })
  base_fee: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 5000 })
  per_km_fee?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 500000 })
  free_above?: number;

  @IsBoolean()
  @IsOptional()
  @ApiProperty({ example: true })
  cod_enabled?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 100000 })
  cod_min_order_value?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  @ApiProperty({ example: 2000000 })
  cod_max_order_value?: number;
}

export class UpdateShippingFeeDto {
  @IsString()
  @IsOptional()
  country?: string;

  @IsString()
  @IsOptional()
  area?: string;

  @IsNumber()
  @IsOptional()
  @Min(0)
  min_distance?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  max_distance?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  base_fee?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  per_km_fee?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  free_above?: number;

  @IsBoolean()
  @IsOptional()
  cod_enabled?: boolean;

  @IsNumber()
  @IsOptional()
  @Min(0)
  cod_min_order_value?: number;

  @IsNumber()
  @IsOptional()
  @Min(0)
  cod_max_order_value?: number;
}
