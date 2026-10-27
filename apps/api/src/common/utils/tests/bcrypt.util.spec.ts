import * as bcryptjs from 'bcryptjs';
import { BcryptService } from '../bcrypt.util';

describe('BcryptService', () => {
  it('uses a dummy hash with the production cost when no hash is provided', async () => {
    const service = new BcryptService();
    const comparePassword = jest
      .spyOn(service, 'comparePassword')
      .mockResolvedValue(false);

    await expect(
      service.comparePasswordOrDummy('invalid-password'),
    ).resolves.toBe(false);

    const dummyHash = comparePassword.mock.calls[0][1];
    const currentHash = await service.hashPassword('test-password');
    expect(bcryptjs.getRounds(dummyHash)).toBe(bcryptjs.getRounds(currentHash));
  });

  it('uses the supplied account hash when it exists', async () => {
    const service = new BcryptService();
    const comparePassword = jest
      .spyOn(service, 'comparePassword')
      .mockResolvedValue(true);

    await expect(
      service.comparePasswordOrDummy('password', 'account-password-hash'),
    ).resolves.toBe(true);
    expect(comparePassword).toHaveBeenCalledWith(
      'password',
      'account-password-hash',
    );
  });
});
