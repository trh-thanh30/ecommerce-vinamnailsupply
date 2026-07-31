import { PartialType } from '@nestjs/mapped-types';
import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import {
  IsBoolean,
  IsNotEmpty,
  IsNumber,
  IsOptional,
  IsString,
  IsUUID,
  Matches,
  Min,
} from 'class-validator';

export class CreateShippingZoneDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ default: 'UK' })
  @IsString()
  @IsOptional()
  country?: string;

  @ApiProperty({ example: 'SW' })
  @IsString()
  @IsNotEmpty()
  postcode_pattern: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class UpdateShippingZoneDto extends PartialType(CreateShippingZoneDto) {}

export class CreateCodPostcodeDto {
  @ApiProperty({ example: 'L15' })
  @IsString()
  @IsNotEmpty()
  @Matches(/^[A-Za-z]{1,2}(?:\d[A-Za-z0-9]?)?$/, {
    message: 'Use a UK postcode area or outward code, for example L or L15',
  })
  postcode_pattern: string;

  @ApiPropertyOptional({ example: 'Liverpool' })
  @IsString()
  @IsOptional()
  display_name?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class UpdateCodPostcodeDto extends PartialType(CreateCodPostcodeDto) {}

export class CreateShippingCarrierDto {
  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class UpdateShippingCarrierDto extends PartialType(
  CreateShippingCarrierDto,
) {}

export class CreateShippingServiceDto {
  @ApiProperty()
  @IsUUID()
  carrier_id: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  name: string;

  @ApiProperty()
  @IsString()
  @IsNotEmpty()
  code: string;

  @ApiPropertyOptional()
  @IsString()
  @IsOptional()
  description?: string | null;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  supports_liquid?: boolean;

  @ApiPropertyOptional({ default: false })
  @IsBoolean()
  @IsOptional()
  supports_flammable?: boolean;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class UpdateShippingServiceDto extends PartialType(
  CreateShippingServiceDto,
) {}

export class CreateShippingRateDto {
  @ApiProperty()
  @IsUUID()
  zone_id: string;

  @ApiProperty()
  @IsUUID()
  service_id: string;

  @ApiProperty({ example: 'SMALL_PARCEL' })
  @IsString()
  @IsNotEmpty()
  parcel_type: string;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  weight_from: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  weight_to: number;

  @ApiProperty()
  @IsNumber()
  @Min(0)
  @Type(() => Number)
  price: number;

  @ApiPropertyOptional({ default: true })
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class UpdateShippingRateDto extends PartialType(CreateShippingRateDto) {}
