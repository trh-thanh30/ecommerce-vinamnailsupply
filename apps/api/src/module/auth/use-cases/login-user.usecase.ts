import { Injectable, Logger } from '@nestjs/common';
import { User, customer_tier, user_role, user_status } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { BcryptService } from 'common/helpers/bcrypt.util';
import {
  UnauthorizedError,
  ValidationError,
} from 'common/response/client-errors';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { LoginDto } from '../dto/login.dto';
import { AuthTokenService } from '../service/auth-token.service';
import { VerificationSessionService } from '../service/verification-session.service';
import {
  hashAuthIdentifier,
  normalizeAuthIdentifier,
} from '../utils/auth-security.util';

const DUMMY_PASSWORD_HASH =
  '$2b$10$jqQ4CZow5cj.zNGm4Sw.VuwDvV1ZmigN01P1aEWLH7.yGqE4I.Weu';

export interface AuthResponse {
  access_token: string;
  refresh_token: string;
  user: User & { customer_tier: customer_tier };
  requiresVerification?: boolean;
}

@Injectable()
export class LoginUserUseCase implements BaseUseCase<LoginDto, AuthResponse> {
  private readonly logger = new Logger(LoginUserUseCase.name);
  private readonly errorMessages = {
    INVALID_CREDENTIALS: 'Invalid email/username or password',
    EMAIL_NOT_VERIFIED: 'Please verify your email before logging in',
    ACCOUNT_INACTIVE: 'Account is inactive. Please contact support',
  } as const;

  constructor(
    private readonly prismaService: PrismaService,
    private readonly bcryptService: BcryptService,
    private readonly tokenService: AuthTokenService,
    private readonly verificationSessionService: VerificationSessionService,
  ) {}

  async execute(
    dto: LoginDto,
    requiredRole?: user_role,
  ): Promise<AuthResponse> {
    const identifier = dto.usernameOrEmail.trim();
    const normalizedEmail = normalizeAuthIdentifier(identifier);

    // Find user by email or username
    const user = await this.prismaService.user.findFirst({
      where: {
        OR: [{ email: normalizedEmail }, { username: identifier }],
      },
      include: {
        customer: {
          select: {
            customer_tier: true,
          },
        },
      },
    });
    const isPasswordValid = await this.bcryptService.comparePassword(
      dto.password,
      user?.password ?? DUMMY_PASSWORD_HASH,
    );

    if (
      !user ||
      !isPasswordValid ||
      (requiredRole !== undefined && user.role !== requiredRole)
    ) {
      this.logAdminLoginEvent(
        requiredRole,
        'auth.admin_login_failed',
        identifier,
        'invalid_credentials',
      );
      throw new UnauthorizedError(this.errorMessages.INVALID_CREDENTIALS);
    }
    if (user.status !== user_status.ACTIVE) {
      throw new ValidationError(this.errorMessages.ACCOUNT_INACTIVE);
    }
    // Check if user requires verification
    if (!user.is_verified) {
      const sessionId = await this.verificationSessionService.createSession(
        user.email,
      );
      throw new ValidationError(
        this.errorMessages.EMAIL_NOT_VERIFIED,
        'EMAIL_NOT_VERIFIED',
        {
          requiresVerification: true,
          sessionId,
        },
      );
    }

    // Validate user can login
    this.validateUserCanLogin(user);

    // Generate tokens
    const authCustomerTier =
      user.customer?.customer_tier ?? customer_tier.MEMBER;
    const tokens = this.tokenService.generateTokenPair({
      id: user.id,
      email: user.email,
      role: user.role,
      customer_tier: authCustomerTier,
      status: user.status,
      username: user.username,
    });

    // Update refresh token in database
    await this.updateUserRefreshToken(user.id, tokens.refresh_token);

    this.logAdminLoginEvent(
      requiredRole,
      'auth.admin_login_succeeded',
      identifier,
      'success',
      user.id,
    );

    return {
      ...tokens,
      user: {
        ...user,
        customer_tier: authCustomerTier,
      },
    };
  }

  private logAdminLoginEvent(
    requiredRole: user_role | undefined,
    event: string,
    identifier: string,
    reason: string,
    userId?: string,
  ): void {
    if (requiredRole !== user_role.ADMIN) {
      return;
    }

    const payload = {
      event,
      identifierHash: hashAuthIdentifier(identifier),
      reason,
      ...(userId ? { userId } : {}),
    };

    if (event === 'auth.admin_login_failed') {
      this.logger.warn(payload);
      return;
    }

    this.logger.log(payload);
  }

  private validateUserCanLogin(user: User): void {
    if (user.status !== user_status.ACTIVE) {
      throw new ValidationError(this.errorMessages.ACCOUNT_INACTIVE);
    }
  }

  private async updateUserRefreshToken(
    userId: string,
    refreshToken: string,
  ): Promise<void> {
    await this.prismaService.user.update({
      where: { id: userId },
      data: { refresh_token: refreshToken },
    });
  }
}
