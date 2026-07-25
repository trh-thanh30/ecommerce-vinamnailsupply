import { ApiPropertyOptional } from '@nestjs/swagger';
import {
  INVOICE_TEMPLATE_KEYS,
  type InvoiceTemplateColorMap,
} from '@repo/shared/core';
import {
  IsBoolean,
  IsIn,
  IsOptional,
  IsString,
  MaxLength,
  ValidateNested,
} from 'class-validator';
import { Type } from 'class-transformer';

class TemplateColorsEntryDto {
  @IsString()
  @IsOptional()
  primary?: string;

  @IsString()
  @IsOptional()
  secondary?: string;

  @IsString()
  @IsOptional()
  accent?: string;
}

class TemplateColorsDto {
  @ValidateNested()
  @Type(() => TemplateColorsEntryDto)
  @IsOptional()
  default?: TemplateColorsEntryDto;

  @ValidateNested()
  @Type(() => TemplateColorsEntryDto)
  @IsOptional()
  modern?: TemplateColorsEntryDto;

  @ValidateNested()
  @Type(() => TemplateColorsEntryDto)
  @IsOptional()
  receipt?: TemplateColorsEntryDto;
}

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

  @ApiPropertyOptional({
    description: 'Per-template color palettes',
    example: {
      default: { primary: '#111827', secondary: '#6b7280', accent: '#f3f4f6' },
      modern: { primary: '#111827', secondary: '#6b7280', accent: '#f3f4f6' },
      receipt: { primary: '#111827', secondary: '#6b7280', accent: '#f3f4f6' },
    },
  })
  @ValidateNested()
  @Type(() => TemplateColorsDto)
  @IsOptional()
  template_colors?: Partial<InvoiceTemplateColorMap>;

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
