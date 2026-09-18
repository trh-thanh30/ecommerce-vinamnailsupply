import 'reflect-metadata';
import { ValidationPipe } from '@nestjs/common';
import { plainToInstance } from 'class-transformer';
import { validateSync } from 'class-validator';
import {
  UpdateAdminOrderDto,
  UpdateAdminOrderItemDto,
} from '../dto/update-admin-order.dto';
import { getAdminOrderChangedFields } from '../helpers/admin-order-edit.changes';

const comparableOrder = {
  items: [],
  customer_id: '11111111-1111-4111-8111-111111111111',
  address_id: '22222222-2222-4222-8222-222222222222',
  receiver_name: 'Jane',
  email: 'jane@example.com',
  receiver_phone: '07000000000',
  shipping_address: 'Old address',
  zip_code: 'OLD 1AA',
  discount_amount: 5,
  shipping_fee: 2,
  note: null,
};

async function transformRequest(payload: Record<string, unknown>) {
  return new ValidationPipe({ transform: true, whitelist: true }).transform(
    payload,
    { type: 'body', metatype: UpdateAdminOrderDto },
  );
}

describe('UpdateAdminOrderDto transforms', () => {
  it('accepts an omitted or blank audit reason', async () => {
    const omitted = await transformRequest({
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      note: 'Updated note',
    });
    const blank = await transformRequest({
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: '   ',
      note: 'Updated note',
    });

    expect(omitted.edit_reason).toBeUndefined();
    expect(blank.edit_reason).toBeUndefined();
  });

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

  it('accepts an order date and rejects gateway payment methods in order edit', () => {
    const valid = plainToInstance(UpdateAdminOrderDto, {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      created_at: '2026-08-15T10:00:00.000Z',
      payment_method: 'CASH',
    });
    const invalid = plainToInstance(UpdateAdminOrderDto, {
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      created_at: 'not-a-date',
      payment_method: 'STRIPE',
    });

    expect(validateSync(valid)).toHaveLength(0);
    expect(validateSync(invalid).map((error) => error.property)).toEqual(
      expect.arrayContaining(['created_at', 'payment_method']),
    );
  });

  it('ignores omitted properties after Nest ValidationPipe transformation', async () => {
    const dto = await transformRequest({
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Update note only',
      note: 'Updated note',
    });

    expect(getAdminOrderChangedFields(comparableOrder, dto)).toEqual(['note']);
  });

  it('ignores empty relation strings but preserves explicit null unlink operations', async () => {
    const emptyDto = await transformRequest({
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Update note only',
      customer_id: '',
      address_id: '',
      note: 'Updated note',
    });
    const unlinkDto = await transformRequest({
      expected_updated_at: '2026-08-22T10:00:00.000Z',
      edit_reason: 'Unlink customer and address',
      customer_id: null,
      address_id: null,
    });

    expect(getAdminOrderChangedFields(comparableOrder, emptyDto)).toEqual([
      'note',
    ]);
    expect(getAdminOrderChangedFields(comparableOrder, unlinkDto)).toEqual([
      'customer_id',
      'address_id',
    ]);
  });
});
