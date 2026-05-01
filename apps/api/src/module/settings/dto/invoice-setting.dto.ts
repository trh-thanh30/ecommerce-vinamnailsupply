import { ApiPropertyOptional } from '@nestjs/swagger';
import { INVOICE_TEMPLATE_KEYS } from '@repo/shared';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  Matches,
  MaxLength,
} from 'class-validator';

export class UpdateInvoiceSettingDto {
  @ApiPropertyOptional({ enum: INVOICE_TEMPLATE_KEYS })
  @IsIn([...INVOICE_TEMPLATE_KEYS])
  @IsOptional()
  template_key?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(120)
  @IsOptional()
  brand_name?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(1000)
  @IsOptional()
  logo_url?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(500)
  @IsOptional()
  business_address?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(160)
  @IsOptional()
  contact_email?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(120)
  @IsOptional()
  seller_name?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(500)
  @IsOptional()
  footer_note?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(500)
  @IsOptional()
  payment_note?: string | null;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(80)
  @IsOptional()
  invoice_title?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  invoice_number_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  invoice_date_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(60)
  @IsOptional()
  customer_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(60)
  @IsOptional()
  payment_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(60)
  @IsOptional()
  products_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  price_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  quantity_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  amount_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  subtotal_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  discount_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  shipping_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  grand_total_label?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(40)
  @IsOptional()
  sold_by_label?: string;

  @ApiPropertyOptional({ example: '#111827' })
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  @IsOptional()
  primary_color?: string;

  @ApiPropertyOptional({ example: '#6b7280' })
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  @IsOptional()
  secondary_color?: string;

  @ApiPropertyOptional({ example: '#f3f4f6' })
  @IsString()
  @Matches(/^#[0-9a-fA-F]{6}$/)
  @IsOptional()
  accent_color?: string;

  @ApiPropertyOptional()
  @IsString()
  @MaxLength(80)
  @IsOptional()
  font_family?: string;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  show_sku?: boolean;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  show_payment_status?: boolean;
}
