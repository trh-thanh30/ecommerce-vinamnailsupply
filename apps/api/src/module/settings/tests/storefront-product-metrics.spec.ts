import { plainToInstance } from 'class-transformer';
import { validate } from 'class-validator';
import { DEFAULT_STOREFRONT_SETTING } from '../constants/storefront-setting.constants';
import { UpdateStorefrontSettingDto } from '../dto/storefront-setting.dto';
import { normalizeStorefrontPayload } from '../utils/storefront-setting.utils';

describe('Storefront product metric settings', () => {
  it('defaults both metrics to enabled for existing storefront behaviour', () => {
    expect(DEFAULT_STOREFRONT_SETTING).toMatchObject({
      show_product_views: true,
      show_products_sold: true,
    });
  });

  it('accepts independent toggles and preserves false in the update payload', async () => {
    const dto = plainToInstance(UpdateStorefrontSettingDto, {
      show_product_views: false,
      show_products_sold: true,
    });
    expect(await validate(dto)).toHaveLength(0);
    expect(normalizeStorefrontPayload(dto)).toEqual({
      show_product_views: false,
      show_products_sold: true,
    });
    expect(
      normalizeStorefrontPayload(
        plainToInstance(UpdateStorefrontSettingDto, {
          show_products_sold: false,
        }),
      ),
    ).toEqual({ show_products_sold: false });
    expect(normalizeStorefrontPayload({})).toEqual({});
  });

  it.each(['false', 0, null])(
    'rejects non-boolean toggle %p',
    async (value) => {
      const dto = plainToInstance(UpdateStorefrontSettingDto, {
        show_product_views: value,
        show_products_sold: value,
      });
      const errors = await validate(dto);
      expect(errors.map(({ property }) => property).sort()).toEqual([
        'show_product_views',
        'show_products_sold',
      ]);
    },
  );
});
