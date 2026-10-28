import { ApiProperty, ApiPropertyOptional } from '@nestjs/swagger';
import {
  ArrayMaxSize,
  ArrayMinSize,
  ArrayUnique,
  IsArray,
  IsBoolean,
  IsIn,
  IsDefined,
  IsEnum,
  IsInt,
  MinLength,
  IsOptional,
  IsString,
  IsUUID,
  Max,
  MaxLength,
  Min,
  ValidateNested,
  ValidateIf,
} from 'class-validator';
import {
  homepage_product_section_category_sort,
  homepage_product_section_fallback,
  homepage_product_section_selection_mode,
} from '@prisma/client';
import { Transform, Type } from 'class-transformer';

class StorefrontFooterLinkDto {
  @IsString()
  @MaxLength(80)
  label: string;

  @IsString()
  @MaxLength(500)
  href: string;
}

class StorefrontSocialLinkDto {
  @IsIn(['instagram', 'facebook', 'twitter', 'youtube'])
  platform: string;

  @IsString()
  @MaxLength(500)
  href: string;
}

class StorefrontFooterConfigDto {
  @IsString()
  @MaxLength(500)
  brand_description: string;

  @IsString()
  @MaxLength(80)
  explore_title: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorefrontFooterLinkDto)
  explore_links: StorefrontFooterLinkDto[];

  @IsString()
  @MaxLength(80)
  information_title: string;

  @IsString()
  @MaxLength(500)
  address: string;

  @IsString()
  @MaxLength(80)
  phone: string;

  @IsString()
  @MaxLength(160)
  email: string;

  @IsArray()
  @IsString({ each: true })
  @MaxLength(80, { each: true })
  business_hours: string[];

  @IsString()
  @MaxLength(80)
  newsletter_title: string;

  @IsString()
  @MaxLength(300)
  newsletter_description: string;

  @IsString()
  @MaxLength(80)
  copyright_name: string;

  @IsString()
  @MaxLength(160)
  copyright_note: string;

  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorefrontSocialLinkDto)
  social_links: StorefrontSocialLinkDto[];
}

class StorefrontHeroBannerDto {
  @IsString()
  @MaxLength(80)
  id: string;

  @IsString()
  @MaxLength(1000)
  desktop_image_url: string;

  @IsString()
  @MaxLength(1000)
  mobile_image_url: string;

  @IsString()
  @MaxLength(160)
  alt_text: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

class StorefrontCampaignBannerDto {
  @IsString()
  @MaxLength(80)
  id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  image_url: string;

  @IsString()
  @MaxLength(160)
  alt_text: string;

  @IsString()
  @MaxLength(500)
  href: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

class StorefrontMiniBannerDto {
  @IsString()
  @MaxLength(80)
  id: string;

  @IsString()
  @MinLength(1)
  @MaxLength(1000)
  image_url: string;

  @IsString()
  @MaxLength(160)
  title: string;

  @IsString()
  @MaxLength(300)
  description: string;

  @IsString()
  @MaxLength(500)
  href: string;

  @IsOptional()
  @IsBoolean()
  is_active?: boolean;
}

export class UpdateStorefrontSettingDto {
  @ApiPropertyOptional({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  home_best_sellers_limit?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  home_latest_products_limit?: number;

  @ApiPropertyOptional({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  home_most_viewed_limit?: number;

  @ApiPropertyOptional({ type: [String] })
  @IsArray()
  @IsString({ each: true })
  @IsOptional()
  header_category_ids?: string[];

  @ApiPropertyOptional({ type: [StorefrontHeroBannerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorefrontHeroBannerDto)
  @IsOptional()
  hero_banners?: StorefrontHeroBannerDto[];

  @ApiPropertyOptional({ type: [StorefrontCampaignBannerDto] })
  @IsArray()
  @ArrayMinSize(2)
  @ArrayMaxSize(2)
  @ValidateNested({ each: true })
  @Type(() => StorefrontCampaignBannerDto)
  @IsOptional()
  campaign_banners?: StorefrontCampaignBannerDto[];

  @ApiPropertyOptional({ type: [StorefrontMiniBannerDto] })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(3)
  @ValidateNested({ each: true })
  @Type(() => StorefrontMiniBannerDto)
  @IsOptional()
  mini_banners?: StorefrontMiniBannerDto[];

  @ApiPropertyOptional()
  @ValidateNested()
  @Type(() => StorefrontFooterConfigDto)
  @IsOptional()
  footer_config?: StorefrontFooterConfigDto;
}

export class UpdateHomepageProductSectionDto {
  @ApiPropertyOptional({ minLength: 1, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  @IsOptional()
  title?: string;

  @ApiPropertyOptional({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  @IsOptional()
  product_limit?: number;

  @ApiPropertyOptional()
  @IsBoolean()
  @IsOptional()
  is_active?: boolean;
}

export class CreateHomepageProductSectionDto {
  @ApiProperty({ minLength: 1, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title: string;

  @ApiProperty({ enum: ['MANUAL', 'CATEGORY'] })
  @IsIn(['MANUAL', 'CATEGORY'])
  selection_mode: 'MANUAL' | 'CATEGORY';

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf(
    (dto: CreateHomepageProductSectionDto) => dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsUUID('4')
  category_id?: string | null;

  @ApiProperty({ enum: homepage_product_section_category_sort })
  @IsEnum(homepage_product_section_category_sort)
  category_sort: homepage_product_section_category_sort;

  @ApiProperty()
  @IsBoolean()
  include_descendants: boolean;

  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  product_limit: number;

  @ApiProperty()
  @IsBoolean()
  is_active: boolean;

  @ApiProperty({ type: [String], maxItems: 60 })
  @IsArray()
  @ArrayMaxSize(60)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  pinned_product_ids: string[];
}

export class ReplaceHomepageProductSectionPinsDto {
  @ApiProperty({ type: [String], maxItems: 60 })
  @IsArray()
  @ArrayMaxSize(60)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  pinned_product_ids: string[];
}

export class PreviewHomepageProductSectionDto {
  @ApiProperty({ enum: homepage_product_section_selection_mode })
  @IsEnum(homepage_product_section_selection_mode)
  selection_mode: homepage_product_section_selection_mode;

  @ApiProperty({ enum: homepage_product_section_fallback })
  @IsEnum(homepage_product_section_fallback)
  fallback_strategy: homepage_product_section_fallback;

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf(
    (dto: PreviewHomepageProductSectionDto) =>
      dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsUUID('4')
  category_id?: string | null;

  @ApiProperty({ enum: homepage_product_section_category_sort })
  @IsEnum(homepage_product_section_category_sort)
  category_sort: homepage_product_section_category_sort;

  @ApiProperty()
  @IsBoolean()
  include_descendants: boolean;

  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  product_limit: number;

  @ApiProperty({ type: [String], maxItems: 60 })
  @IsArray()
  @ArrayMaxSize(60)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  pinned_product_ids: string[];
}

export class SaveHomepageProductSectionDto {
  @ApiProperty({ format: 'uuid' })
  @IsUUID('4')
  id: string;

  @ApiProperty({ minLength: 1, maxLength: 80 })
  @Transform(({ value }) => (typeof value === 'string' ? value.trim() : value))
  @IsString()
  @MinLength(1)
  @MaxLength(80)
  title: string;

  @ApiProperty({ enum: homepage_product_section_selection_mode })
  @IsEnum(homepage_product_section_selection_mode)
  selection_mode: homepage_product_section_selection_mode;

  @ApiProperty({ enum: homepage_product_section_fallback })
  @IsEnum(homepage_product_section_fallback)
  fallback_strategy: homepage_product_section_fallback;

  @ApiPropertyOptional({ format: 'uuid', nullable: true })
  @ValidateIf(
    (dto: SaveHomepageProductSectionDto) => dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsUUID('4')
  category_id?: string | null;

  @ApiProperty({ enum: homepage_product_section_category_sort })
  @IsEnum(homepage_product_section_category_sort)
  category_sort: homepage_product_section_category_sort;

  @ApiProperty()
  @IsBoolean()
  include_descendants: boolean;

  @ApiProperty({ minimum: 1, maximum: 60 })
  @IsInt()
  @Min(1)
  @Max(60)
  product_limit: number;

  @ApiProperty()
  @IsBoolean()
  is_active: boolean;

  @ApiProperty({ type: [String], maxItems: 60 })
  @IsArray()
  @ArrayMaxSize(60)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  pinned_product_ids: string[];
}

export class SaveStorefrontHomepageDto extends UpdateStorefrontSettingDto {
  @ApiProperty({
    type: [SaveHomepageProductSectionDto],
    minItems: 3,
    maxItems: 12,
  })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(12)
  @ArrayUnique((section: SaveHomepageProductSectionDto) => section.id)
  @ValidateNested({ each: true })
  @Type(() => SaveHomepageProductSectionDto)
  homepage_product_sections: SaveHomepageProductSectionDto[];
}

export class ReorderHomepageProductSectionsDto {
  @ApiProperty({ type: [String], minItems: 3, maxItems: 12 })
  @IsArray()
  @ArrayMinSize(3)
  @ArrayMaxSize(12)
  @ArrayUnique()
  @IsUUID('4', { each: true })
  section_ids: string[];
}

export class UpdateHomepageProductSectionSourceDto {
  @ApiProperty({ enum: ['DEFAULT_ALGORITHM', 'MANUAL', 'CATEGORY'] })
  @IsIn(['DEFAULT_ALGORITHM', 'MANUAL', 'CATEGORY'])
  selection_mode: 'DEFAULT_ALGORITHM' | 'MANUAL' | 'CATEGORY';

  @ApiPropertyOptional({ format: 'uuid' })
  @ValidateIf(
    (dto: UpdateHomepageProductSectionSourceDto) =>
      dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsUUID('4')
  category_id?: string;

  @ApiPropertyOptional({ enum: homepage_product_section_category_sort })
  @ValidateIf(
    (dto: UpdateHomepageProductSectionSourceDto) =>
      dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsEnum(homepage_product_section_category_sort)
  category_sort?: homepage_product_section_category_sort;

  @ApiPropertyOptional()
  @ValidateIf(
    (dto: UpdateHomepageProductSectionSourceDto) =>
      dto.selection_mode === 'CATEGORY',
  )
  @IsDefined()
  @IsBoolean()
  include_descendants?: boolean;
}

export class UpdateStorefrontHeroBannersDto {
  @ApiPropertyOptional({ type: [StorefrontHeroBannerDto] })
  @IsArray()
  @ValidateNested({ each: true })
  @Type(() => StorefrontHeroBannerDto)
  hero_banners: StorefrontHeroBannerDto[];
}
