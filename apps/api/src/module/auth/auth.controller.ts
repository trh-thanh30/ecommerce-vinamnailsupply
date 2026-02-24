import { Body, Controller, Post, Res } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { ApiSuccess } from 'common/decorators';
import { Public } from 'common/decorators/public.decorator';
import express from 'express';
import { ForgotPasswordDto } from './dto/forgot-password.dto';
import { LoginDto } from './dto/login.dto';
import { RegisterDto } from './dto/register.dto';
import { ResetPasswordDto } from './dto/reset-password.dto';
import { VerifyEmailDto } from './dto/verify-email.dto';
import { ForgotPasswordUseCase } from './use-cases/forgot-password.usecase';
import { LoginUserUseCase } from './use-cases/login-user.usecase';
import { RegisterUserUseCase } from './use-cases/register-user.usecase';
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
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    return {
      access_token: result.access_token,
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        role: result.user.role,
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
      httpOnly: true,
      // secure: process.env.NODE_ENV === 'production',
      sameSite: 'strict',
      maxAge: 1000 * 60 * 60 * 24 * 7,
    });
    return {
      access_token: result.access_token,
      user: {
        id: result.user.id,
        email: result.user.email,
        username: result.user.username,
        role: result.user.role,
      },
    };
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
}
