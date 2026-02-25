import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import { inventory_action } from '@prisma/client';
import { Type } from 'class-transformer';
import {
  IsEnum,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  Min,
} from 'class-validator';

export class UpdateStockDto {
  @ApiProperty({ enum: inventory_action, description: 'Inventory action type' })
  @IsEnum(inventory_action)
  @IsNotEmpty({ message: 'Action is required' })
  action: inventory_action;

  @ApiProperty({
    description: 'Quantity to change (absolute value)',
    example: 10,
  })
  @IsInt()
  @Min(1, { message: 'Quantity must be at least 1' })
  @Type(() => Number)
  quantity: number;

  @ApiPropertyOptional({
    description: 'Note for this change',
    example: 'Manual adjustment',
  })
  @IsString()
  @IsOptional()
  note?: string;

  @ApiPropertyOptional({ description: 'Reference ID (e.g. Order ID)' })
  @IsString()
  @IsOptional()
  ref_id?: string;
}
