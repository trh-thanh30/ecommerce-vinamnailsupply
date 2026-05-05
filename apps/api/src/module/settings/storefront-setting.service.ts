import { Injectable } from '@nestjs/common';
import { Prisma } from '@prisma/client';
import {
  DEFAULT_STOREFRONT_FOOTER_CONFIG,
  DEFAULT_STOREFRONT_SETTING_VALUES,
  type StorefrontFooterConfig,
} from '@repo/shared';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { UpdateStorefrontSettingDto } from './dto/storefront-setting.dto';

export const DEFAULT_STOREFRONT_SETTING_ID = 'default';

export const DEFAULT_STOREFRONT_SETTING = {
  id: DEFAULT_STOREFRONT_SETTING_ID,
  ...DEFAULT_STOREFRONT_SETTING_VALUES,
  footer_config:
    DEFAULT_STOREFRONT_FOOTER_CONFIG as unknown as Prisma.InputJsonValue,
};

@Injectable()
export class StorefrontSettingService {
  constructor(private readonly prisma: PrismaService) {}

  getSetting() {
    return (this.prisma as any).storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      update: {},
      create: DEFAULT_STOREFRONT_SETTING,
    });
  }

  updateSetting(dto: UpdateStorefrontSettingDto) {
    const payload = this.normalizePayload(dto);

    return (this.prisma as any).storefrontSetting.upsert({
      where: { id: DEFAULT_STOREFRONT_SETTING_ID },
      create: {
        ...DEFAULT_STOREFRONT_SETTING,
        ...payload,
      },
      update: payload,
    });
  }

  private normalizePayload(dto: UpdateStorefrontSettingDto) {
    const footer_config = dto.footer_config
      ? this.normalizeFooterConfig(dto.footer_config as StorefrontFooterConfig)
      : undefined;

    return {
      ...dto,
      ...(footer_config && {
        footer_config: footer_config as unknown as Prisma.InputJsonValue,
      }),
      ...(dto.header_category_ids && {
        header_category_ids: Array.from(new Set(dto.header_category_ids)),
      }),
    };
  }

  private normalizeFooterConfig(config: StorefrontFooterConfig) {
    const trimText = (value: string) => value.trim();

    return {
      ...DEFAULT_STOREFRONT_FOOTER_CONFIG,
      ...config,
      brand_description: trimText(config.brand_description),
      explore_title: trimText(config.explore_title),
      explore_links: config.explore_links
        .map((link) => ({
          label: trimText(link.label),
          href: trimText(link.href),
        }))
        .filter((link) => link.label && link.href),
      information_title: trimText(config.information_title),
      address: trimText(config.address),
      phone: trimText(config.phone),
      email: trimText(config.email),
      business_hours: config.business_hours.map(trimText).filter(Boolean),
      newsletter_title: trimText(config.newsletter_title),
      newsletter_description: trimText(config.newsletter_description),
      copyright_name: trimText(config.copyright_name),
      copyright_note: trimText(config.copyright_note),
      social_links: config.social_links
        .map((link) => ({
          platform: link.platform,
          href: trimText(link.href),
        }))
        .filter((link) => link.href),
    };
  }
}
