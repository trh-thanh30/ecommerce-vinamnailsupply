import 'reflect-metadata';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  UpdateAdminOrderDto,
  UpdateAdminOrderItemDto,
} from '../dto/update-admin-order.dto';

describe('UpdateAdminOrderDto transforms', () => {
  it('preserves explicit null relation values for unlink operations', () => {
    const dto = plainToInstance(UpdateAdminOrderDto, {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Customer requested a change',
      customer_id: null,
      address_id: null,
      items: [
        {
          product_id: '11111111-1111-4111-8111-111111111111',
          variant_id: null,
          quantity: 1,
          unit_price: 10,
        },
      ],
    });

    expect(dto.customer_id).toBeNull();
    expect(dto.address_id).toBeNull();
    expect(dto.items?.[0]?.variant_id).toBeNull();
  });

  it('normalizes empty relation inputs to undefined', () => {
    const dto = plainToInstance(UpdateAdminOrderDto, {
      customer_id: '',
      address_id: '',
    });
    const item = plainToInstance(UpdateAdminOrderItemDto, {
      variant_id: '',
    });

    expect(dto.customer_id).toBeUndefined();
    expect(dto.address_id).toBeUndefined();
    expect(item.variant_id).toBeUndefined();
  });

  it('rejects an explicitly empty item list', () => {
    const dto = plainToInstance(UpdateAdminOrderDto, {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Remove all items',
      items: [],
    });

    expect(validateSync(dto).some((error) => error.property === 'items')).toBe(
      true,
    );
  });
});
