import { validate } from 'class-validator';
import { CreateCategoryDto } from '../dto/create-category.dto';
import { UpdateCategoryDto } from '../dto/update-category.dto';

describe('category banner API validation', () => {
  it('accepts a separate banner and thumbnail', async () => {
    const dto = Object.assign(new CreateCategoryDto(), {
      name: 'Nail Brushes',
      image_url: 'https://cdn.test/thumbnail.jpg',
      banner_url: 'https://cdn.test/banner.jpg',
    });
    expect(await validate(dto)).toEqual([]);
  });

  it.each([undefined, null, 'https://cdn.test/banner.jpg'])(
    'allows an omitted, removed, or replaced banner: %s',
    async (banner_url) => {
      const dto = Object.assign(new UpdateCategoryDto(), { banner_url });
      expect(await validate(dto)).toEqual([]);
    },
  );

  it('rejects invalid banner URLs', async () => {
    const dto = Object.assign(new UpdateCategoryDto(), {
      banner_url: 'not-a-url',
    });
    expect(await validate(dto)).toEqual([
      expect.objectContaining({ property: 'banner_url' }),
    ]);
  });
});
