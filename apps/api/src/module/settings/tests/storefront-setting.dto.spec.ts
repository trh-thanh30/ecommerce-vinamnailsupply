import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import {
  CreateHomepageProductSectionDto,
  PreviewHomepageProductSectionDto,
  ReorderHomepageProductSectionsDto,
  ReplaceHomepageProductSectionPinsDto,
  UpdateHomepageProductSectionDto,
  UpdateHomepageProductSectionSourceDto,
} from '../dto/storefront-setting.dto';

describe('CreateHomepageProductSectionDto', () => {
  it('accepts a custom manual section', async () => {
    const dto = Object.assign(new CreateHomepageProductSectionDto(), {
      title: 'Featured products',
      selection_mode: 'MANUAL',
      category_id: null,
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 20,
      is_active: true,
      pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects the protected default algorithm for custom sections', async () => {
    const dto = Object.assign(new CreateHomepageProductSectionDto(), {
      title: 'Featured products',
      selection_mode: 'DEFAULT_ALGORITHM',
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 20,
      is_active: true,
      pinned_product_ids: [],
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'selection_mode' }),
      ]),
    );
  });
});

describe('ReorderHomepageProductSectionsDto', () => {
  it('accepts a unique ordered list of section IDs', async () => {
    const dto = Object.assign(new ReorderHomepageProductSectionsDto(), {
      section_ids: [
        '00000000-0000-4000-8000-000000000003',
        '00000000-0000-4000-8000-000000000001',
        '00000000-0000-4000-8000-000000000002',
      ],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects duplicate section IDs', async () => {
    const id = '00000000-0000-4000-8000-000000000001';
    const dto = Object.assign(new ReorderHomepageProductSectionsDto(), {
      section_ids: [id, id, id],
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'section_ids' }),
      ]),
    );
  });
});

describe('UpdateHomepageProductSectionDto', () => {
  it('accepts the editable system-section fields', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionDto(), {
      title: 'Popular products',
      product_limit: 24,
      is_active: true,
    });

    await expect(
      validate(dto, { whitelist: true, forbidNonWhitelisted: true }),
    ).resolves.toHaveLength(0);
  });

  it.each([0, 61, 1.5])(
    'rejects an invalid product limit of %s',
    async (limit) => {
      const dto = Object.assign(new UpdateHomepageProductSectionDto(), {
        product_limit: limit,
      });

      const errors = await validate(dto);

      expect(errors).toEqual(
        expect.arrayContaining([
          expect.objectContaining({ property: 'product_limit' }),
        ]),
      );
    },
  );

  it('rejects a blank section name after trimming', async () => {
    const dto = plainToInstance(UpdateHomepageProductSectionDto, {
      title: '   ',
    });

    const errors = await validate(dto);

    expect(errors).toEqual(
      expect.arrayContaining([expect.objectContaining({ property: 'title' })]),
    );
  });

  it('rejects attempts to change the protected fallback strategy', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionDto(), {
      fallback_strategy: 'NONE',
    });

    const errors = await validate(dto, {
      whitelist: true,
      forbidNonWhitelisted: true,
    });

    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'fallback_strategy' }),
      ]),
    );
  });
});

describe('ReplaceHomepageProductSectionPinsDto', () => {
  it('accepts an ordered list of unique product IDs', async () => {
    const dto = Object.assign(new ReplaceHomepageProductSectionPinsDto(), {
      pinned_product_ids: [
        '00000000-0000-4000-8000-000000000011',
        '00000000-0000-4000-8000-000000000012',
      ],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('rejects duplicate product IDs', async () => {
    const productId = '00000000-0000-4000-8000-000000000011';
    const dto = Object.assign(new ReplaceHomepageProductSectionPinsDto(), {
      pinned_product_ids: [productId, productId],
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'pinned_product_ids' }),
      ]),
    );
  });
});

describe('UpdateHomepageProductSectionSourceDto', () => {
  it('accepts manual mode for hybrid sections', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionSourceDto(), {
      selection_mode: 'MANUAL',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('accepts a complete category source', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionSourceDto(), {
      selection_mode: 'CATEGORY',
      category_id: '00000000-0000-4000-8000-000000000021',
      category_sort: 'MOST_VIEWED',
      include_descendants: true,
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });

  it('requires a category when category mode is selected', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionSourceDto(), {
      selection_mode: 'CATEGORY',
      category_sort: 'LATEST',
      include_descendants: true,
    });

    const errors = await validate(dto);
    expect(errors).toEqual(
      expect.arrayContaining([
        expect.objectContaining({ property: 'category_id' }),
      ]),
    );
  });

  it('accepts the default algorithm without category fields', async () => {
    const dto = Object.assign(new UpdateHomepageProductSectionSourceDto(), {
      selection_mode: 'DEFAULT_ALGORITHM',
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});

describe('PreviewHomepageProductSectionDto', () => {
  it('accepts an unsaved hybrid algorithm preview', async () => {
    const dto = Object.assign(new PreviewHomepageProductSectionDto(), {
      selection_mode: 'DEFAULT_ALGORITHM',
      fallback_strategy: 'BEST_SELLERS',
      category_sort: 'LATEST',
      include_descendants: true,
      product_limit: 12,
      pinned_product_ids: ['00000000-0000-4000-8000-000000000011'],
    });

    await expect(validate(dto)).resolves.toHaveLength(0);
  });
});
