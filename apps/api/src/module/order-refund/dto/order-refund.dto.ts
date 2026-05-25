import {
  ArrayMinSize,
  IsArray,
  IsBoolean,
  IsInt,
  IsNotEmpty,
  IsOptional,
  IsString,
  IsUUID,
  Min,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

export class FullRefundDto {
  @IsString()
  @IsNotEmpty()
  reason: string;

  @IsOptional()
  @IsBoolean()
  notify_customer?: boolean = true;

  @IsOptional()
  @IsBoolean()
  return_to_inventory?: boolean = false;
}

export class PartialRefundItemDto {
  @IsUUID()
  order_item_id: string;

  @IsInt()
  @Min(1)
  quantity: number;

  @IsOptional()
  @IsBoolean()
  return_to_inventory?: boolean = false;

  @IsOptional()
  @IsInt()
  @Min(0)
  restock_quantity?: number = 0;
}

export class PartialRefundDto {
  @IsString()
  @IsNotEmpty()
  reason: string;

  @IsArray()
  @ArrayMinSize(1)
  @ValidateNested({ each: true })
  @Type(() => PartialRefundItemDto)
  items: PartialRefundItemDto[];

  @IsOptional()
  @IsBoolean()
  notify_customer?: boolean = true;
}
