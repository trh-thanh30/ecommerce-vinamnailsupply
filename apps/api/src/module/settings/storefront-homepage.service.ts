import { Injectable } from '@nestjs/common';
import type {
  StorefrontHomepageData,
  StorefrontSetting,
} from '@repo/shared/core';
import { ProductService } from 'app/module/product/product.service';
import type { ProductPricingUser } from 'app/module/product/use-cases/product-business-rules';
import { StorefrontCacheService } from './storefront-cache.service';
import { StorefrontSettingReaderService } from './storefront-setting-reader.service';

@Injectable()
export class StorefrontHomepageService {
  constructor(
    private readonly reader: StorefrontSettingReaderService,
    private readonly productService: ProductService,
    private readonly cache: StorefrontCacheService,
  ) {}

  async getHomepage(
    pricingUser?: ProductPricingUser | null,
  ): Promise<StorefrontHomepageData> {
    const cached = await this.cache.getHomepage(pricingUser?.customer_tier);
    if (cached) return cached;

    const setting =
      (await this.reader.getSetting()) as unknown as StorefrontSetting;
    const visibleSections = setting.homepage_product_sections
      .filter(
        (section) =>
          section.is_active &&
          (section.selection_mode !== 'CATEGORY' ||
            (Boolean(section.category_id) &&
              section.category?.is_active !== false &&
              section.category?.is_deleted !== true)),
      )
      .sort((left, right) => left.position - right.position);
    const productSections = await Promise.all(
      visibleSections.map(async (section) => ({
        section,
        products: (await this.productService.findHomepageSectionProducts(
          section,
          pricingUser,
        )) as unknown as StorefrontHomepageData['product_sections'][number]['products'],
      })),
    );
    const result: StorefrontHomepageData = {
      setting,
      product_sections: productSections,
    };

    await this.cache.setHomepage(result, pricingUser?.customer_tier);
    return result;
  }
}
