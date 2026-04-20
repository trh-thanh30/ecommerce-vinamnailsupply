import {
  Body,
  Controller,
  Get,
  Inject,
  Patch,
  Post,
  Req,
  Res,
  UploadedFile,
  UseInterceptors,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { type ConfigType } from '@nestjs/config';
import { type User as CurrentUser, user_role } from '@prisma/client';
import { User } from 'app/common/decorators/user.decorator';
import { cookieConfig } from 'app/config';
import { AssetsService } from 'app/module/assets/assets.service';
import { AssetAccessTypeDto } from 'app/module/assets/dto/upload-asset.dto';
import { ChangePasswordUseCase } from 'app/module/auth/use-cases/change-password.usecase';
import { RefreshTokenUseCase } from 'app/module/auth/use-cases/refresh-token.usecase';
import { UsersService } from 'app/module/user/user.service';
import { ApiSuccess } from 'common/decorators';
import { Public } from 'common/decorators/public.decorator';
import { BadRequestError, ConflictError, NotFoundError } from 'common/response';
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
  @ApiSuccess('Login successful')
  async loginAdmin(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const result = await this.loginUserUseCase.execute(dto, user_role.ADMIN);
    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
      partitioned: this.configCookie.partitioned,
    });
    res.cookie('has_rt', '1', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
    });

    return {
      access_token: result.access_token,
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        role: result.user.role,
        customer_tier: result.user.customer_tier,
      },
    };
  }

  @Public()
  @Post('login')
  @ApiSuccess('Login successful')
  async login(
    @Body() dto: LoginDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const result = await this.loginUserUseCase.execute(dto);
    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
      partitioned: this.configCookie.partitioned,
    });
    res.cookie('has_rt', '1', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
    });

    return {
      access_token: result.access_token,
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        role: result.user.role,
        customer_tier: result.user.customer_tier,
      },
    };
  }

  @Public()
  @Post('refresh')
  @ApiSuccess('Token refreshed successfully')
  async refresh(
    @Req() req: express.Request,
    @Res({ passthrough: true }) res: express.Response,
  ): Promise<{ access_token: string }> {
    const refreshToken = (req.cookies as Record<string, string>)?.refresh_token;
    const result = await this.refreshTokenUseCase.execute(refreshToken);

    res.cookie('refresh_token', result.refresh_token, {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
      partitioned: this.configCookie.partitioned,
    });
    res.cookie('has_rt', '1', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      maxAge: this.configCookie.maxAge,
    });

    return {
      access_token: result.access_token,
    };
  }

  @Get('me')
  @ApiSuccess('User profile retrieved successfully')
  async me(@User() user: CurrentUser) {
    const profile = await this.usersService.findById(user.id);
    if (!profile) {
      throw new NotFoundError('User not found');
    }

    return this.toAuthUser(profile);
  }

  @Patch('me')
  @ApiSuccess('User profile updated successfully')
  async updateProfile(
    @User() user: CurrentUser,
    @Body() dto: UpdateProfileDto,
  ) {
    await this.assertProfileIsUnique(user.id, dto);

    const updated = await this.usersService.update(user.id, dto);
    return this.toAuthUser(updated);
  }

  @Patch('me/avatar')
  @UseInterceptors(FileInterceptor('file'))
  @ApiSuccess('User avatar updated successfully')
  async updateAvatar(
    @User() user: CurrentUser,
    @UploadedFile() file: Express.Multer.File,
  ) {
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
    const updated = await this.usersService.update(user.id, {
      avatar_url: asset.url,
    });

    return this.toAuthUser(updated);
  }

  @Patch('change-password')
  @ApiSuccess('Password changed successfully')
  async changePassword(
    @User() user: CurrentUser,
    @Body() dto: ChangePasswordDto,
    @Res({ passthrough: true }) res: express.Response,
  ) {
    const { success } = await this.changePasswordUseCase.execute(user.id, dto);
    if (success) {
      res.clearCookie('refresh_token');
      res.clearCookie('has_rt');
    }
  }

  @Public()
  @Post('logout')
  @ApiSuccess('Logged out successfully')
  logout(@Res({ passthrough: true }) res: express.Response) {
    res.clearCookie('refresh_token', {
      httpOnly: this.configCookie.httpOnly,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
      partitioned: this.configCookie.partitioned,
    });
    res.clearCookie('has_rt', {
      httpOnly: false,
      secure: this.configCookie.secure,
      sameSite: this.configCookie.sameSite,
      path: this.configCookie.path,
    });
  }

  @Public()
  @Post('verify')
  @ApiSuccess('Account verified successfully')
  async verify(@Body() body: VerifyEmailDto) {
    await this.verifyAccountUseCase.execute(body);
  }

  @Public()
  @Post('forgot-password')
  @ApiSuccess('If your email is in our system, you will receive a reset code.')
  async forgotPassword(@Body() dto: ForgotPasswordDto) {
    const sessionId = await this.forgotPasswordUseCase.execute(dto);
    return { sessionId };
  }

  @Public()
  @Post('reset-password')
  @ApiSuccess('Your password has been reset successfully.')
  async resetPassword(@Body() dto: ResetPasswordDto) {
    await this.resetPasswordUseCase.execute(dto);
  }

  @Public()
  @Post('resend-verification')
  @ApiSuccess('Verification code resent successfully.')
  async resendVerification(@Body('sessionId') sessionId: string) {
    await this.resendVerificationUseCase.execute({ sessionId });
  }

  @Public()
  @Post('request-verification')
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

  private toAuthUser(user: CurrentUser) {
    return {
      id: user.id,
      email: user.email,
      username: user.username,
      full_name: user.full_name,
      phone: user.phone,
      avatar_url: user.avatar_url,
      role: user.role,
      customer_tier: user.customer_tier,
      status: user.status,
      is_verified: user.is_verified,
      created_at: user.created_at,
      updated_at: user.updated_at,
    };
  }
}
