import { BadRequestException, NotFoundException } from '@nestjs/common';
import { inventory_action } from '@prisma/client';
import {
  assertCanFulfill,
  assertCanReserve,
  assertInventoryExists,
  assertNonNegativeStock,
  calculateStockChange,
} from '../use-cases/inventory-business-rules';

describe('inventory business rules', () => {
  it('throws when inventory record does not exist', () => {
    expect(() => assertInventoryExists(null)).toThrow(NotFoundException);
    expect(() => assertInventoryExists(null, 'Custom missing')).toThrow(
      'Custom missing',
    );
  });

  it('maps inventory actions to signed stock changes', () => {
    expect(calculateStockChange(inventory_action.IMPORT, 5)).toBe(5);
    expect(calculateStockChange(inventory_action.RETURN, 5)).toBe(5);
    expect(calculateStockChange(inventory_action.EXPORT, 5)).toBe(-5);
    expect(calculateStockChange(inventory_action.DAMAGE, 5)).toBe(-5);
    expect(calculateStockChange(inventory_action.ADJUST, -2)).toBe(-2);
  });

  it('prevents negative stock, over-reservation, and over-fulfillment', () => {
    expect(() => assertNonNegativeStock(-1)).toThrow(BadRequestException);
    expect(() =>
      assertCanReserve({ quantity: 10, reserved: 4 } as any, 7),
    ).toThrow('Insufficient available stock to reserve');
    expect(() =>
      assertCanFulfill({ quantity: 10, reserved: 2 } as any, 3),
    ).toThrow('Reserved quantity is less than fulfillment quantity');

    expect(() => assertNonNegativeStock(0)).not.toThrow();
    expect(() =>
      assertCanReserve({ quantity: 10, reserved: 4 } as any, 6),
    ).not.toThrow();
    expect(() =>
      assertCanFulfill({ quantity: 10, reserved: 3 } as any, 3),
    ).not.toThrow();
  });
});
