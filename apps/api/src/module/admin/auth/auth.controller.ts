import { Body, Controller, Post, Res } from '@nestjs/common';
import { user_role } from '@prisma/client';
import { Roles } from 'app/common/decorators/roles.decorator';
import { ApiSuccess } from 'common/decorators';
import { Public } from 'common/decorators/public.decorator';
import express from 'express';
import { LoginDto } from './dto/login.dto';
import { LoginUserUseCase } from './use-cases/login-admin.usecase';

@Controller('admin/auth')
export class AuthController {
  constructor(private readonly loginUserUseCase: LoginUserUseCase) {}

  @Roles([user_role.ADMIN])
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
}
