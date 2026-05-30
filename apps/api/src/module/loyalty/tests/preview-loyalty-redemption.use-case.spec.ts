import { PreviewLoyaltyRedemptionUseCase } from '../use-cases/preview-loyalty-redemption.use-case';

function makeRepository(overrides: Record<string, unknown> = {}) {
  return {
    getSetting: jest.fn().mockResolvedValue({
      is_enabled: true,
      min_points_to_redeem: 10,
      point_value: 1,
      max_redeem_percent: 50,
      redemption_mode: 'PRODUCT_SUBTOTAL',
    }),
    findCustomerById: jest.fn().mockResolvedValue({
      id: 'customer-1',
      user_id: 'user-1',
      loyalty_enabled: true,
      loyalty_points_balance: 100,
    }),
    ...overrides,
  } as any;
}

describe('PreviewLoyaltyRedemptionUseCase', () => {
  it('rejects missing customer, disabled loyalty, and low requested points', async () => {
    await expect(
      new PreviewLoyaltyRedemptionUseCase(
        makeRepository({ findCustomerById: jest.fn().mockResolvedValue(null) }),
      ).execute('customer-1', { points: 10, subtotal: 100 } as any),
    ).rejects.toThrow('Customer not found');

    await expect(
      new PreviewLoyaltyRedemptionUseCase(
        makeRepository({
          getSetting: jest.fn().mockResolvedValue({
            is_enabled: false,
            min_points_to_redeem: 10,
          }),
        }),
      ).execute('customer-1', { points: 10, subtotal: 100 } as any),
    ).rejects.toThrow('Loyalty points are disabled');

    await expect(
      new PreviewLoyaltyRedemptionUseCase(makeRepository()).execute(
        'customer-1',
        { points: 5, subtotal: 100 } as any,
      ),
    ).rejects.toThrow('Minimum 10 points required to redeem');
  });

  it('returns redemption preview for eligible customers', async () => {
    const useCase = new PreviewLoyaltyRedemptionUseCase(makeRepository());

    await expect(
      useCase.execute('customer-1', {
        points: 80,
        subtotal: 100,
        shipping_fee: 10,
      } as any),
    ).resolves.toMatchObject({
      requested_points: 80,
      usable_points: 80,
      effective_points: 50,
      discount_amount: 50,
    });
  });
});
