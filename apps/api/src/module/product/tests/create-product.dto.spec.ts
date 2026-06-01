import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import { CreateProductDto } from '../dto/create-product.dto';

function transformAndValidate(payload: Record<string, unknown>) {
  const dto = plainToInstance(CreateProductDto, payload, {
    enableImplicitConversion: true,
  });
  const errors = validateSync(dto, {
    whitelist: true,
    forbidNonWhitelisted: true,
  });

  return { dto, errors };
}

describe('CreateProductDto', () => {
  it('keeps multipart false booleans as false with implicit conversion enabled', () => {
    const { dto, errors } = transformAndValidate({
      name: 'Gel Polish',
      category_id: '550e8400-e29b-41d4-a716-446655440000',
      tax_category_id: '550e8400-e29b-41d4-a716-446655440001',
      base_price: '10',
      is_physical: 'true',
      is_liquid: 'false',
      is_big_size: 'false',
      is_flammable: 'false',
      no_free_shipping: 'false',
      is_featured: 'false',
      is_tracking: 'false',
    });

    expect(errors).toEqual([]);
    expect(dto).toMatchObject({
      is_physical: true,
      is_liquid: false,
      is_big_size: false,
      is_flammable: false,
      no_free_shipping: false,
      is_featured: false,
      is_tracking: false,
    });
  });
});
