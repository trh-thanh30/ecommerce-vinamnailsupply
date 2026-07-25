jest.mock('uuid', () => ({
  v4: () => 'mock-uuid',
}));

import { UsersService } from '../user.service';

describe('UsersService hard delete', () => {
  it('hard deletes the user and cleans up its managed avatar', async () => {
    const user = {
      id: 'user-1',
      avatar_url: 'https://cdn.test/avatar.jpg',
    };
    const prisma = {
      user: {
        findUnique: jest.fn().mockResolvedValue(user),
        delete: jest.fn().mockResolvedValue(user),
      },
    } as any;
    const assetsService = {
      deleteAssetByUrl: jest.fn().mockResolvedValue(undefined),
    } as any;
    const service = new UsersService(prisma, {} as any, assetsService);

    await service.delete('user-1');

    expect(prisma.user.delete).toHaveBeenCalledWith({
      where: { id: 'user-1' },
    });
    expect(assetsService.deleteAssetByUrl).toHaveBeenCalledWith(
      user.avatar_url,
      expect.any(Object),
    );
  });
});
