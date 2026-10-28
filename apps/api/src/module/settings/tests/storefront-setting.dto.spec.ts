import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  PreviewHomepageProductSectionDto,
  SaveStorefrontHomepageDto,
} from '../dto/storefront-setting.dto';

const systemSections = [
  ['00000000-0000-4000-8000-000000000001', 'MOST_VIEWED'],
  ['00000000-0000-4000-8000-000000000002', 'LATEST_PRODUCTS'],
  ['00000000-0000-4000-8000-000000000003', 'BEST_SELLERS'],
].map(([id, fallback_strategy]) => ({
  id,
  title: fallback_strategy,
  selection_mode: 'DEFAULT_ALGORITHM',
  fallback_strategy,
  category_id: null,
  category_sort: 'LATEST',
  include_descendants: true,
  product_limit: 20,
  is_active: true,
  pinned_product_ids: [],
  excluded_product_ids: [],
}));

describe('SaveStorefrontHomepageDto', () => {
  it('accepts one complete homepage save request', async () => {
    const dto = plainToInstance(SaveStorefrontHomepageDto, {
      homepage_product_sections: systemSections,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects duplicate section IDs', async () => {
    const dto = plainToInstance(SaveStorefrontHomepageDto, {
      homepage_product_sections: [
        systemSections[0],
        { ...systemSections[1], id: systemSections[0]?.id },
        systemSections[2],
      ],
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'homepage_product_sections' }),
      ]),
    );
  });

  it('requires a category ID for category mode', async () => {
    const dto = plainToInstance(SaveStorefrontHomepageDto, {
      homepage_product_sections: [
        { ...systemSections[0], selection_mode: 'CATEGORY' },
        systemSections[1],
        systemSections[2],
      ],
    });

    const errors = await validate(dto);
    expect(errors[0]?.children?.[0]?.children).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'category_id' }),
      ]),
    );
  });

  it('rejects duplicate pinned product IDs and limits above 60', async () => {
    const productId = '00000000-0000-4000-8000-000000000011';
    const dto = plainToInstance(SaveStorefrontHomepageDto, {
      homepage_product_sections: [
        {
          ...systemSections[0],
          product_limit: 61,
          pinned_product_ids: [productId, productId],
          excluded_product_ids: [],
        },
        systemSections[1],
        systemSections[2],
      ],
    });

    const errors = await validate(dto);
    const sectionErrors = errors[0]?.children?.[0]?.children ?? [];
    expect(sectionErrors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'product_limit' }),
        expect.objectContaining({ property: 'pinned_product_ids' }),
      ]),
    );
  });
});

describe('PreviewHomepageProductSectionDto', () => {
  it('accepts an unsaved hybrid section preview', async () => {
    const dto = plainToInstance(PreviewHomepageProductSectionDto, {
      selection_mode: 'DEFAULT_ALGORITHM',
      fallback_strategy: 'BEST_SELLERS',
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 12,
      pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
      excluded_product_ids: [],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
