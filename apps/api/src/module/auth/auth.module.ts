import { Module } from '@nestjs/common';
import { ConfigModule } from '@nestjs/config';
import { cookieConfig } from 'app/config';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { AssetsModule } from 'app/module/assets/assets.module';
import { RedisModule } from 'app/database/redis/redis.module';
import { ChangePasswordUseCase } from 'app/module/auth/use-cases/change-password.usecase';
import { ForgotPasswordUseCase } from 'app/module/auth/use-cases/forgot-password.usecase';
import { RefreshTokenUseCase } from 'app/module/auth/use-cases/refresh-token.usecase';
import { ResetPasswordUseCase } from 'app/module/auth/use-cases/reset-password.usecase';
import { BcryptService } from 'common/helpers/bcrypt.util';
import { CodeService } from 'common/helpers/code.util';
import { EmailModule } from 'module/email/email.module';
import { UsersModule } from 'module/user/user.module';
import { VerificationModule } from 'module/verification/verification.module';
import { AuthController } from './auth.controller';
import { AuthTokenService } from './service/auth-token.service';
import { VerificationSessionService } from './service/verification-session.service';
import { LoginUserUseCase } from './use-cases/login-user.usecase';
import { RegisterUserUseCase } from './use-cases/register-user.usecase';
import { RequestVerificationUseCase } from './use-cases/request-verification.usecase';
import { ResendVerificationUseCase } from './use-cases/resend-verification.usecase';
import { VerifyAccountUseCase } from './use-cases/verify-account.usecase';

@Module({
  controllers: [AuthController],
  providers: [
    RegisterUserUseCase,
    LoginUserUseCase,
    VerifyAccountUseCase,
    ResendVerificationUseCase,
    ForgotPasswordUseCase,
    ResetPasswordUseCase,
    RefreshTokenUseCase,
    RequestVerificationUseCase,
    PrismaService,
    CodeService,
    AuthTokenService,
    VerificationSessionService,
    BcryptService,
    ChangePasswordUseCase,
  ],
  imports: [
    AssetsModule,
    UsersModule,
    EmailModule,
    VerificationModule,
    RedisModule,
    ConfigModule.forFeature(cookieConfig),
  ],
  exports: [
    RegisterUserUseCase,
    LoginUserUseCase,
    VerifyAccountUseCase,
    ResendVerificationUseCase,
    AuthTokenService,
    VerificationSessionService,
    RefreshTokenUseCase,
    RequestVerificationUseCase,
  ],
})
export class AuthModule {}
