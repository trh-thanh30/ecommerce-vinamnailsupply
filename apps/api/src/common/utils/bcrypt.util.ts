import { Injectable } from '@nestjs/common';
import * as bcryptjs from 'bcryptjs';

const SALT_PASSWORD = 10;
const DUMMY_PASSWORD_HASH =
  '$2b$10$jqQ4CZow5cj.zNGm4Sw.VuwDvV1ZmigN01P1aEWLH7.yGqE4I.Weu';

@Injectable()
export class BcryptService {
  async hashPassword(password: string): Promise<string> {
    return await bcryptjs.hash(password, SALT_PASSWORD);
  }

  async comparePassword(
    password: string,
    hashPassword: string,
  ): Promise<boolean> {
    return await bcryptjs.compare(password, hashPassword);
  }

  /**
   * Always performs a bcrypt comparison, even when an account has no stored
   * password. This reduces the timing difference between an unknown account
   * and an account with an invalid password.
   */
  async comparePasswordOrDummy(
    password: string,
    hashPassword?: string | null,
  ): Promise<boolean> {
    return await this.comparePassword(
      password,
      hashPassword ?? DUMMY_PASSWORD_HASH,
    );
  }
}
