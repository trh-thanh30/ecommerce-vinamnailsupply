import { IsArray, IsBoolean, IsOptional, IsUUID } from 'class-validator';

export class UpdateCustomerLoyaltyDto {
  @IsBoolean()
  loyalty_enabled: boolean;

  @IsOptional()
  @IsBoolean()
  all?: boolean;

  @IsOptional()
  @IsArray()
  @IsUUID('all', { each: true })
  customer_ids?: string[];
}
