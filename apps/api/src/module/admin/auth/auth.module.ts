import { Module } from '@nestjs/common';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { RedisModule } from 'app/database/redis/redis.module';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { CodeService } from 'common/helpers/code.util';
import { EmailModule } from 'module/email/email.module';
import { UsersModule } from 'module/user/user.module';
import { VerificationModule } from 'module/verification/verification.module';
import { AuthController } from './auth.controller';
import { AuthTokenService } from './service/auth-token.service';
import { VerificationSessionService } from './service/verification-session.service';
import { LoginUserUseCase } from './use-cases/login-admin.usecase';

@Module({
  controllers: [AuthController],
  providers: [
    LoginUserUseCase,
    PrismaService,
    CodeService,
    AuthTokenService,
    VerificationSessionService,
    BcryptService,
  ],
  imports: [UsersModule, EmailModule, VerificationModule, RedisModule],
  exports: [LoginUserUseCase, AuthTokenService, VerificationSessionService],
})
export class AuthModule {}
