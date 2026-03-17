import { IsString, IsOptional, IsNumber, Min } from 'class-validator';
import { ApiProperty } from '@nestjs/swagger';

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
}
