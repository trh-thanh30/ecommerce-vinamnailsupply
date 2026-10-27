import { RedisService } from 'app/database/redis/redis.service';
import { ProductRepository } from '../../repositories/product.repository';
import { RecordProductViewUseCase } from '../record-product-view.use-case';

describe('RecordProductViewUseCase', () => {
  const makeUseCase = (lockResult: 'OK' | null = 'OK') => {
    const setViewLock = jest.fn().mockResolvedValue(lockResult);
    const deleteViewLock = jest.fn().mockResolvedValue(1);
    const incrementViewCount = jest
      .fn()
      .mockResolvedValue({ id: 'product-1', view_count: 11 });
    const redisClient = {
      set: setViewLock,
    };
    const redisService = {
      getClient: jest.fn().mockReturnValue(redisClient),
      del: deleteViewLock,
    } as unknown as RedisService;
    const productRepository = {
      incrementViewCount,
    } as unknown as ProductRepository;

    return {
      setViewLock,
      deleteViewLock,
      incrementViewCount,
      redisService,
      productRepository,
      useCase: new RecordProductViewUseCase(productRepository, redisService),
    };
  };

  it('increments the first view for a product and visitor', async () => {
    const { incrementViewCount, setViewLock, useCase } = makeUseCase();

    await expect(
      useCase.execute('product-1', 'guest:visitor-1'),
    ).resolves.toEqual({ counted: true, view_count: 11 });

    expect(setViewLock).toHaveBeenCalledWith(
      'product-view:product-1:guest:visitor-1',
      '1',
      'EX',
      3600,
      'NX',
    );
    expect(incrementViewCount).toHaveBeenCalledWith('product-1');
  });

  it('does not increment a duplicate view within the deduplication window', async () => {
    const { incrementViewCount, useCase } = makeUseCase(null);

    await expect(
      useCase.execute('product-1', 'guest:visitor-1'),
    ).resolves.toEqual({ counted: false });

    expect(incrementViewCount).not.toHaveBeenCalled();
  });

  it('releases the deduplication key when incrementing the database fails', async () => {
    const { deleteViewLock, incrementViewCount, useCase } = makeUseCase();
    incrementViewCount.mockRejectedValue(new Error('database unavailable'));

    await expect(useCase.execute('product-1', 'user:user-1')).rejects.toThrow(
      'database unavailable',
    );

    expect(deleteViewLock).toHaveBeenCalledWith(
      'product-view:product-1:user:user-1',
    );
  });
});
