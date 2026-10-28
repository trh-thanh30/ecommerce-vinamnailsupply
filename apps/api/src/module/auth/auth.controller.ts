import {
  Body,
  Controller,
  Get,
  Headers,
  Inject,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { type ConfigType } from '@nestjs/config';
import { FileInterceptor } from '@nestjs/platform-express';
import { Throttle } from '@nestjs/throttler';
import {
  customer_tier,
  user_role,
  type User as CurrentUser,
} from '@prisma/client';
import { ApiSuccess } from 'app/common/decorators/api-response.decorator';
import { Public } from 'app/common/decorators/public.decorator';
import { User } from 'app/common/decorators/user.decorator';
import {
  BadRequestError,
  ConflictError,
  NotFoundError,
  UnauthorizedError,
} from 'app/common/response';
import { cookieConfig } from 'app/config';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';
import { ChangePasswordUseCase } from 'app/module/auth/use-cases/change-password.usecase';
import { RefreshTokenUseCase } from 'app/module/auth/use-cases/refresh-token.usecase';
import { UsersService } from 'app/module/user/user.service';
import express from 'express';
import { ChangePasswordDto } from './dto/change-password.dto';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { RequestVerificationDto } from './dto/request-verification.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { UpdateProfileDto } from './dto/update-profile.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordUseCase } from './use-cases/forgot-password.usecase';
import { LoginUserUseCase } from './use-cases/login-user.usecase';
import { RegisterUserUseCase } from './use-cases/register-user.usecase';
import { RequestVerificationUseCase } from './use-cases/request-verification.usecase';
import { ResendVerificationUseCase } from './use-cases/resend-verification.usecase';
import { ResetPasswordUseCase } from './use-cases/reset-password.usecase';
import { VerifyAccountUseCase } from './use-cases/verify-account.usecase';
import {
  ADMIN_LOGIN_THROTTLE,
  AUTH_RECOVERY_THROTTLE,
} from './utils/auth-throttle.util';

type AuthRequestUser = CurrentUser & { customer_tier?: customer_tier };

@Controller('auth')
export class AuthController {
  constructor(
    private readonly registerUserUseCase: RegisterUserUseCase,
    private readonly loginUserUseCase: LoginUserUseCase,
    private readonly verifyAccountUseCase: VerifyAccountUseCase,
    private readonly forgotPasswordUseCase: ForgotPasswordUseCase,
    private readonly resetPasswordUseCase: ResetPasswordUseCase,
    private readonly refreshTokenUseCase: RefreshTokenUseCase,
    private readonly resendVerificationUseCase: ResendVerificationUseCase,
    private readonly requestVerificationUseCase: RequestVerificationUseCase,
    private readonly changePasswordUseCase: ChangePasswordUseCase,
    private readonly usersService: UsersService,
    private readonly assetsService: AssetsService,
    @Inject(cookieConfig.KEY)
    private readonly configCookie: ConfigType<typeof cookieConfig>,
  ) {}

  @Public()
  @Post('register')
  @ApiSuccess(
    'Account registered successfully. Please check your email for verification.',
  )
  async register(@Body() dto: RegisterDto) {
    const result = await this.registerUserUseCase.execute(dto);
    return result;
  }

  @Public()
  @Post('login-admin')
  @Throttle(ADMIN_LOGIN_THROTTLE)
  @ApiSuccess('Login successful')
  async loginAdmin(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const result = await this.loginUserUseCase.execute(dto, user_role.ADMIN);
    this.setRefreshCookies(res, 'admin', result.refresh_token);

    return {
      access_token: result.access_token,
      user: await this.toAuthUser(result.user.id),
    };
  }

  @Public()
  @Post('login')
  @ApiSuccess('Login successful')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const result = await this.loginUserUseCase.execute(dto, user_role.USER);
    this.setRefreshCookies(res, 'client', result.refresh_token);

    return {
      access_token: result.access_token,
      user: await this.toAuthUser(result.user.id),
    };
  }

  @Public()
  @Post('refresh')
  @ApiSuccess('Token refreshed successfully')
  async refresh(
    @Headers('x-auth-context') authContext: string | undefined,
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: express.Response,
  ): Promise<{ access_token: string }> {
    const context = this.resolveAuthContext(authContext);
    const cookieNames = this.getRefreshCookieNames(context);
    const refreshToken = (req.cookies as Record<string, string>)?.[
      cookieNames.refreshToken
    ];

    try {
      const result = await this.refreshTokenUseCase.execute(
        refreshToken,
        this.getRequiredRole(context),
      );

      this.setRefreshCookies(res, context, result.refresh_token);

      return {
        access_token: result.access_token,
      };
    } catch (error) {
      this.clearRefreshCookies(res, context);
      throw error;
    }
  }

  @Get('me')
  @ApiSuccess('User profile retrieved successfully')
  async me(
    @User() user: AuthRequestUser,
    @Headers('x-auth-context') authContext: string | undefined,
  ) {
    this.assertUserMatchesAuthContext(
      user,
      this.resolveAuthContext(authContext),
    );

    const profile = await this.usersService.findAuthProfileById(user.id);
    if (!profile) {
      throw new NotFoundError('User not found');
    }

    return this.toAuthUser(profile.id);
  }

  @Patch('me')
  @ApiSuccess('User profile updated successfully')
  async updateProfile(
    @User() user: AuthRequestUser,
    @Headers('x-auth-context') authContext: string | undefined,
    @Body() dto: UpdateProfileDto,
  ) {
    this.assertUserMatchesAuthContext(
      user,
      this.resolveAuthContext(authContext),
    );
    await this.assertProfileIsUnique(user.id, dto);

    await this.usersService.update(user.id, dto);
    return this.toAuthUser(user.id);
  }

  @Patch('me/avatar')
  @UseInterceptors(FileInterceptor('file'))
  @ApiSuccess('User avatar updated successfully')
  async updateAvatar(
    @User() user: AuthRequestUser,
    @Headers('x-auth-context') authContext: string | undefined,
    @UploadedFile() file: Express.Multer.File,
  ) {
    this.assertUserMatchesAuthContext(
      user,
      this.resolveAuthContext(authContext),
    );

    if (!file) {
      throw new BadRequestError('Avatar file is required');
    }

    const asset = await this.assetsService.uploadFile(user, file, {
      folder: 'avatars',
      type: 'IMAGE',
      accessType: AssetAccessTypeDto.PUBLIC,
      entityId: user.id,
      entityType: 'user',
    });
    await this.usersService.update(user.id, {
      avatar_url: asset.url,
    });

    return this.toAuthUser(user.id);
  }

  @Patch('change-password')
  @ApiSuccess('Password changed successfully')
  async changePassword(
    @User() user: AuthRequestUser,
    @Body() dto: ChangePasswordDto,
    @Headers('x-auth-context') authContext: string | undefined,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const context = this.resolveAuthContext(authContext);
    this.assertUserMatchesAuthContext(user, context);

    const { success } = await this.changePasswordUseCase.execute(user.id, dto);
    if (success) {
      this.clearRefreshCookies(res, context);
    }
  }

  @Public()
  @Post('logout')
  @ApiSuccess('Logged out successfully')
  logout(
    @Headers('x-auth-context') authContext: string | undefined,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    this.clearRefreshCookies(res, this.resolveAuthContext(authContext));
  }

  @Public()
  @Post('verify')
  @Throttle(AUTH_RECOVERY_THROTTLE)
  @ApiSuccess('Account verified successfully')
  async verify(@Body() body: VerifyEmailDto) {
    await this.verifyAccountUseCase.execute(body);
  }

  @Public()
  @Post('forgot-password')
  @Throttle(AUTH_RECOVERY_THROTTLE)
  @ApiSuccess(
    "If an account exists for this email, we've sent a password reset code. Please check your inbox and spam folder.",
  )
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const sessionId = await this.forgotPasswordUseCase.execute(dto);
    return { sessionId };
  }

  @Public()
  @Post('reset-password')
  @Throttle(AUTH_RECOVERY_THROTTLE)
  @ApiSuccess('Your password has been reset successfully.')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.resetPasswordUseCase.execute(dto);
  }

  @Public()
  @Post('resend-verification')
  @Throttle(AUTH_RECOVERY_THROTTLE)
  @ApiSuccess('Verification code resent successfully.')
  async resendVerification(@Body('sessionId') sessionId: string) {
    await this.resendVerificationUseCase.execute({ sessionId });
  }

  @Public()
  @Post('request-verification')
  @Throttle(AUTH_RECOVERY_THROTTLE)
  @ApiSuccess(
    'If your account exists and is unverified, you will receive a verification code.',
  )
  async requestVerification(@Body() dto: RequestVerificationDto) {
    return await this.requestVerificationUseCase.execute(dto);
  }

  private async assertProfileIsUnique(
    userId: string,
    dto: UpdateProfileDto,
  ): Promise<void> {
    if (dto.email) {
      const existingEmail = await this.usersService.findByEmail(dto.email);
      if (existingEmail && existingEmail.id !== userId) {
        throw new ConflictError('An account with this email already exists');
      }
    }

    if (dto.username) {
      const existingUsername = await this.usersService.findByUsername(
        dto.username,
      );
      if (existingUsername && existingUsername.id !== userId) {
        throw new ConflictError('Username is already taken');
      }
    }

    if (dto.phone) {
      const existingPhone = await this.usersService.findByPhone(dto.phone);
      if (existingPhone && existingPhone.id !== userId) {
        throw new ConflictError('Phone number is already taken');
      }
    }
  }

  private async toAuthUser(userId: string) {
    const user = await this.usersService.findAuthProfileById(userId);
    if (!user) {
      throw new NotFoundError('User not found');
    }

    return {
      id: user.id,
      email: user.email,
      username: user.username,
      full_name: user.full_name,
      phone: user.phone,
      avatar_url: user.avatar_url,
      role: user.role,
      customer_tier: user.customer?.customer_tier ?? customer_tier.MEMBER,
      status: user.status,
      is_verified: user.is_verified,
      created_at: user.created_at,
      updated_at: user.updated_at,
      loyalty_points_balance: user.customer?.loyalty_points_balance ?? 0,
    };
  }

  private resolveAuthContext(authContext?: string): 'client' | 'admin' {
    return authContext === 'admin' ? 'admin' : 'client';
  }

  private getRefreshCookieNames(context: 'client' | 'admin') {
    return context === 'admin'
      ? { refreshToken: 'admin_refresh_token', refreshFlag: 'admin_has_rt' }
      : { refreshToken: 'client_refresh_token', refreshFlag: 'client_has_rt' };
  }

  private getRequiredRole(context: 'client' | 'admin'): user_role {
    return context === 'admin' ? user_role.ADMIN : user_role.USER;
  }

  private assertUserMatchesAuthContext(
    user: AuthRequestUser,
    context: 'client' | 'admin',
  ): void {
    if (user.role !== this.getRequiredRole(context)) {
      throw new UnauthorizedError('Invalid session for this app');
    }
  }

  private setRefreshCookies(
    res: express.Response,
    context: 'client' | 'admin',
    refreshToken: string,
  ) {
    const cookieNames = this.getRefreshCookieNames(context);
    this.clearPartitionedRefreshCookies(res, context);

    res.cookie(cookieNames.refreshToken, refreshToken, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
      partitioned: this.configCookie.partitioned,
    });
    res.cookie(cookieNames.refreshFlag, '1', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
    });

    this.clearLegacyRefreshCookies(res);
  }

  private clearPartitionedRefreshCookies(
    res: express.Response,
    context: 'client' | 'admin',
  ) {
    const cookieNames = this.getRefreshCookieNames(context);

    res.clearCookie(cookieNames.refreshToken, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      partitioned: true,
    });
    res.clearCookie(cookieNames.refreshFlag, {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      partitioned: true,
    });
  }

  private clearRefreshCookies(
    res: express.Response,
    context: 'client' | 'admin',
  ) {
    const cookieNames = this.getRefreshCookieNames(context);

    res.clearCookie(cookieNames.refreshToken, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      partitioned: this.configCookie.partitioned,
    });
    res.clearCookie(cookieNames.refreshFlag, {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
    });

    this.clearLegacyRefreshCookies(res);
  }

  private clearLegacyRefreshCookies(res: express.Response) {
    res.clearCookie('refresh_token', {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
      partitioned: this.configCookie.partitioned,
    });
    res.clearCookie('has_rt', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      domain: this.configCookie.domain,
      path: this.configCookie.path,
    });
  }
}
