import { HardDeleteCouponUseCase } from '../use-cases/hard-delete-coupon.use-case';

describe('HardDeleteCouponUseCase', () => {
  it('hard deletes a coupon in a transaction', async () => {
    const tx = {};
    const repository = {
      transaction: jest.fn((callback) => callback(tx)),
      hardDelete: jest.fn().mockResolvedValue({ id: 'coupon-1' }),
    } as any;
    const getCoupon = {
      execute: jest.fn().mockResolvedValue({ id: 'coupon-1' }),
    } as any;
    const useCase = new HardDeleteCouponUseCase(repository, getCoupon);

    await useCase.execute('coupon-1');

    expect(getCoupon.execute).toHaveBeenCalledWith('coupon-1');
    expect(repository.hardDelete).toHaveBeenCalledWith('coupon-1', tx);
  });
});
