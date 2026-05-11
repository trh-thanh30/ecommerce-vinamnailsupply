import { Injectable } from '@nestjs/common';
import { customer_tier, user_role } from '@prisma/client';
import { PrismaService } from 'app/database/prisma/prisma.service';
import { UnauthorizedError } from 'common/response/client-errors/unauthorized';
import { BaseUseCase } from 'shared/interfaces/base-usecase.interface';
import { AuthTokenService } from '../service/auth-token.service';

export interface RefreshTokenResponse {
  access_token: string;
  refresh_token: string;
}

@Injectable()
export class RefreshTokenUseCase extends BaseUseCase<
  string,
  RefreshTokenResponse
> {
  constructor(
    private readonly prismaService: PrismaService,
    private readonly tokenService: AuthTokenService,
  ) {
    super();
  }

  async execute(
    refreshToken: string,
    requiredRole?: user_role,
  ): Promise<RefreshTokenResponse> {
    if (!refreshToken) {
      throw new UnauthorizedError('Refresh token is missing');
    }

    try {
      // 1. Verify the refresh token
      const decoded = this.tokenService.verifyRefreshToken(refreshToken);

      // 2. Find user and check if token matches
      const user = await this.prismaService.user.findUnique({
        where: { id: decoded.payload.id },
        include: {
          customer: {
            select: {
              customer_tier: true,
            },
          },
        },
      });

      if (!user) {
        throw new UnauthorizedError(
          'Invalid or expired refresh token.',
        ).addDetails({
          reason: 'User not found',
        });
      }

      if (user.refresh_token !== refreshToken) {
        throw new UnauthorizedError(
          'Invalid or expired refresh token.',
        ).addDetails({
          reason: 'Token mismatch in database',
          dbTokenPreview: user.refresh_token
            ? user.refresh_token.substring(0, 10) + '...'
            : 'null',
          incomingTokenPreview: refreshToken.substring(0, 10) + '...',
        });
      }

      if (requiredRole && user.role !== requiredRole) {
        throw new UnauthorizedError('Invalid refresh token for this app');
      }

      // 3. Generate new token pair
      const tokens = this.tokenService.generateTokenPair({
        id: user.id,
        email: user.email,
        username: user.username,
        role: user.role,
        customer_tier: user.customer?.customer_tier ?? customer_tier.MEMBER,
        status: user.status,
      });

      // 4. Update refresh token in database
      await this.prismaService.user.update({
        where: { id: user.id },
        data: { refresh_token: tokens.refresh_token },
      });

      return tokens;
    } catch (error) {
      if (error instanceof UnauthorizedError) {
        throw error;
      }
      throw new UnauthorizedError('Invalid or expired refresh token');
    }
  }
}
