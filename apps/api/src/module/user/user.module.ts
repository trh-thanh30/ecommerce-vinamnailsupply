import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { AuthTokenService } from 'module/auth/service/auth-token.service';
import { AssetsModule } from '../assets/assets.module';
import { UsersController } from './user.controller';
import { UsersService } from './user.service';

@Module({
  imports: [AssetsModule],
  controllers: [UsersController],
  providers: [UsersService, PrismaService, BcryptService, AuthTokenService],
  exports: [UsersService],
})
export class UsersModule {}
